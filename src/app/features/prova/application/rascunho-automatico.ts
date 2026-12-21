import type { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';
import { esperaParaRepetir, falhaPassageira } from '../domain/tentativa';

/** Espera entre a última marcação e o salvamento do rascunho no servidor. */
const ESPERA_MS = 1500;

/**
 * Leva as marcações ao servidor sem o aluno pedir.
 *
 * Um salvamento por vez: em rede lenta, um pedido antigo que chegasse depois apagaria a marcação mais nova.
 * Falha de rede é repetida com espera crescente, porque o envio automático usa o que está salvo no servidor.
 */
export class RascunhoAutomatico<T> {
  private pendente = false;
  private salvando = false;
  private pausado = false;
  private saiu = false;
  private falhas = 0;
  private pedido: Subscription | null = null;
  private espera: ReturnType<typeof setTimeout> | null = null;

  /** @param salvar monta o pedido com as escolhas do momento; `repetindo` indica que o anterior falhou por rede */
  constructor(
    private readonly salvar: (repetindo: boolean) => Observable<T>,
    private readonly aoSalvar: (salvo: T) => void,
    private readonly aoFalhar: () => void,
  ) {}

  /** Há marcação nova. */
  agendar(): void {
    this.pendente = true;
    this.programar(ESPERA_MS);
  }

  /** O envio final está a caminho e leva todas as respostas. */
  pausar(): void {
    this.pausado = true;
    this.cancelarEspera();
  }

  /** O envio final falhou: o que não foi salvo volta para a fila. */
  retomar(): void {
    this.pausado = false;
    this.programar(ESPERA_MS);
  }

  /** O aluno saiu da tela: salva já o que falta, uma única vez. */
  sair(): void {
    this.saiu = true;
    this.programar(0);
  }

  /**
   * A página vai fechar ou ficar em segundo plano: salva já o que falta, sem esperar.
   * O pedido em curso é abandonado porque este leva as mesmas respostas e as mais novas.
   */
  salvarAgora(): void {
    if (!this.pendente || this.pausado) return;
    this.cancelarEspera();
    this.pedido?.unsubscribe();
    this.executar();
  }

  private programar(ms: number): void {
    this.cancelarEspera();
    if (!this.pendente || this.salvando || this.pausado) return;
    if (this.saiu) {
      this.executar();
    } else {
      this.espera = setTimeout(() => this.executar(), ms);
    }
  }

  private executar(): void {
    this.espera = null;
    this.pendente = false;
    this.salvando = true;
    this.pedido = this.salvar(this.falhas > 0).subscribe({
      next: salvo => {
        this.salvando = false;
        this.falhas = 0;
        this.aoSalvar(salvo);
        this.programar(ESPERA_MS);
      },
      error: (erro: HttpErrorResponse) => {
        this.salvando = false;
        this.aoFalhar();
        if (falhaPassageira(erro.status) && !this.saiu) {
          this.pendente = true;
          this.programar(esperaParaRepetir(++this.falhas));
        } else {
          this.programar(ESPERA_MS);
        }
      },
    });
  }

  private cancelarEspera(): void {
    if (this.espera !== null) {
      clearTimeout(this.espera);
      this.espera = null;
    }
  }
}
