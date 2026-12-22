import type { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { ATUALIZACAO_MS, AulaDoAluno } from '../domain/aula-ao-vivo';
import { AulaAoVivoCliente } from '../infrastructure/aula-ao-vivo.cliente';

/**
 * A aula ao vivo do aluno. `acompanhar` consulta a cada dois segundos, para seguir o professor; `verificar` consulta
 * uma vez, para o aviso no início. Fornecida pela tela, que para a consulta ao sair.
 */
@Injectable()
export class AulaAoVivoFachada {
  private readonly cliente = inject(AulaAoVivoCliente);
  readonly aula = signal<AulaDoAluno | null>(null);
  readonly carregado = signal(false);
  readonly enviando = signal(false);
  readonly erro = signal('');
  private relogio?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.parar());
  }

  verificar() {
    this.consultar();
  }

  acompanhar() {
    this.consultar();
    this.parar();
    this.relogio = setInterval(() => this.consultar(), ATUALIZACAO_MS);
  }

  responder(alternativa: string) {
    const aula = this.aula();
    if (!aula?.questao || this.enviando() || aula.minhaResposta) return;
    this.enviando.set(true);
    this.erro.set('');
    this.cliente.responder(aula.id, aula.questao.id, alternativa).subscribe({
      next: a => {
        this.aula.set(a);
        this.enviando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.erro.set(e.status === 409 && e.error?.message ? e.error.message : 'Não foi possível enviar. Tente de novo.');
        this.consultar();
      },
    });
  }

  private consultar() {
    if (this.enviando()) return;
    this.cliente.atual().subscribe({
      next: a => {
        // Mudou de questão: o aviso da anterior não vale mais.
        if (a?.numero !== this.aula()?.numero || a?.fase !== this.aula()?.fase) this.erro.set('');
        this.aula.set(a);
        this.carregado.set(true);
      },
      error: () => this.carregado.set(true),
    });
  }

  private parar() {
    if (this.relogio) clearInterval(this.relogio);
    this.relogio = undefined;
  }
}
