import type { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { COMENTARIO_MAXIMO, FaixaPesquisa } from '../domain/plano';
import { PesquisaCliente } from '../infrastructure/pesquisa.cliente';

const ADIADA = 'pesquisaPilotoAdiada';

/** Pesquisa do piloto no início. Fornecida pelo cartão. */
@Injectable()
export class PesquisaFachada {
  private readonly cliente = inject(PesquisaCliente);
  readonly faixas = signal<FaixaPesquisa[]>([]);
  readonly visivel = signal(false);
  readonly enviando = signal(false);
  readonly agradecimento = signal('');
  readonly erro = signal('');

  carregar() {
    if (sessionStorage.getItem(ADIADA)) return;
    this.cliente.consultar().subscribe({
      next: p => {
        this.faixas.set(p.faixas);
        this.visivel.set(p.pendente && p.faixas.length > 0);
      },
      // Sem a pesquisa o início funciona igual: nada a mostrar.
      error: () => this.visivel.set(false),
    });
  }

  /** {@code faixa} nula registra que a pessoa preferiu não responder. */
  responder(faixa: number | null, comentario: string) {
    if (this.enviando() || comentario.length > COMENTARIO_MAXIMO) return;
    this.enviando.set(true);
    this.erro.set('');
    this.cliente.responder(faixa, comentario).subscribe({
      next: () => this.concluir(faixa === null ? 'Tudo bem, não perguntaremos de novo.' : 'Obrigado! Sua resposta ajuda a definir o plano.'),
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        if (e.status === 409) this.concluir(e.error?.message || 'A pesquisa não está mais disponível.');
        else this.erro.set('Não foi possível enviar. Tente de novo.');
      },
    });
  }

  /** Esconde até a próxima entrada no aplicativo. */
  adiar() {
    sessionStorage.setItem(ADIADA, '1');
    this.visivel.set(false);
  }

  private concluir(mensagem: string) {
    this.enviando.set(false);
    this.visivel.set(false);
    this.agradecimento.set(mensagem);
  }
}
