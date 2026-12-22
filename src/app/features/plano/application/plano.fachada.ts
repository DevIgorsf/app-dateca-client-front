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

  carregar() {
    this.carregando.set(true);
    this.erro.set('');
    this.cliente.meu().subscribe({
      next: p => { this.plano.set(p); this.carregando.set(false); },
      error: () => { this.carregando.set(false); this.erro.set('Não foi possível consultar o seu plano. Tente novamente.'); },
    });
  }
}
