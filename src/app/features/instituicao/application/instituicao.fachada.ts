import type { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ConviteAberto, Minha } from '../domain/instituicao';
import { InstituicaoCliente } from '../infrastructure/instituicao.cliente';

/** Convites recebidos, a instituição atual e o convite aberto pelo link. Fornecida pela tela. */
@Injectable()
export class InstituicaoFachada {
  private readonly cliente = inject(InstituicaoCliente);
  readonly minha = signal<Minha | null>(null);
  readonly aberto = signal<ConviteAberto | null>(null);
  readonly ocupado = signal(false);
  readonly aviso = signal('');
  readonly erro = signal('');

  carregar() {
    // Sem a consulta o início funciona igual: nada a mostrar.
    this.cliente.minha().subscribe({ next: m => this.minha.set(m), error: () => this.minha.set(null) });
  }

  abrir(token: string) {
    this.cliente.abrir(token).subscribe({
      next: c => this.aberto.set(c),
      error: (e: HttpErrorResponse) => this.erro.set(e.status === 404 ? 'Convite não encontrado. Confira o link completo do e-mail.'
        : 'Não foi possível abrir o convite. Tente novamente mais tarde.'),
    });
  }

  aceitar(convite: number, instituicao: string) {
    this.gravar(this.cliente.aceitar(convite), `Você agora participa de ${instituicao}.`);
  }

  recusar(convite: number) {
    this.gravar(this.cliente.recusar(convite), 'Convite recusado.');
  }

  sair(concluir: () => void) {
    this.gravar(this.cliente.sair(), 'Você saiu da instituição.', concluir);
  }

  private gravar(pedido: Observable<Minha>, aviso: string, concluir?: () => void) {
    if (this.ocupado()) return;
    this.aviso.set('');
    this.erro.set('');
    this.ocupado.set(true);
    pedido.subscribe({
      next: m => {
        this.minha.set(m);
        this.aviso.set(aviso);
        this.ocupado.set(false);
        concluir?.();
      },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        this.erro.set(e.status === 409 && e.error?.message ? e.error.message : 'Não foi possível responder. Tente de novo.');
        this.carregar();
      },
    });
  }
}
