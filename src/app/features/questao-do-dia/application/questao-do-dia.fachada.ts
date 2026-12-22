import type { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { QuestaoDoDia, SEM_QUESTAO } from '../domain/questao-do-dia';
import { QuestaoDoDiaCliente } from '../infrastructure/questao-do-dia.cliente';

/** A questão do dia no início. Fornecida pela tela. */
@Injectable()
export class QuestaoDoDiaFachada {
  private readonly cliente = inject(QuestaoDoDiaCliente);
  readonly dia = signal<QuestaoDoDia | null>(null);
  /** Sem questão hoje, ou para quem não é aluno: o cartão não aparece. */
  readonly indisponivel = signal(false);
  readonly enviando = signal(false);
  readonly erro = signal('');

  carregar() {
    this.cliente.hoje().subscribe({
      next: d => this.dia.set(d),
      error: () => this.indisponivel.set(true),
    });
  }

  responder(alternativa: string) {
    if (this.enviando() || this.dia()?.resposta) return;
    this.enviando.set(true);
    this.erro.set('');
    this.cliente.responder(alternativa).subscribe({
      next: d => {
        this.dia.set(d);
        this.enviando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        if (e.status === 409) {
          // Respondida em outra aba ou aparelho: mostra a correção que ficou gravada.
          this.carregar();
        } else {
          this.erro.set(e.status === 404 ? SEM_QUESTAO : 'Não foi possível enviar sua resposta. Tente novamente.');
        }
      },
    });
  }
}
