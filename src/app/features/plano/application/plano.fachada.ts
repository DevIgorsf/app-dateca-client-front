import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { MeuPlano } from '../domain/plano';
import { PlanoCliente } from '../infrastructure/plano.cliente';

/** Plano e consumo do aluno. Fornecida pela tela. */
@Injectable()
export class PlanoFachada {
  private readonly cliente = inject(PlanoCliente);
  readonly plano = signal<MeuPlano | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  /** A conta não tem plano, como a da administração, que usa tudo sem limite. */
  readonly semPlano = signal(false);

  carregar() {
    this.carregando.set(true);
    this.erro.set('');
    this.semPlano.set(false);
    this.cliente.meu().subscribe({
      next: p => { this.plano.set(p); this.carregando.set(false); },
      error: (e: HttpErrorResponse) => {
        this.carregando.set(false);
        if (e.status === 404) this.semPlano.set(true);
        else this.erro.set('Não foi possível consultar o seu plano. Tente novamente.');
      },
    });
  }
}
