import type { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { PainelTurmas, conviteValido } from '../domain/turma';
import { TurmasCliente } from '../infrastructure/turmas.cliente';

/** Turmas e provas recebidas do aluno. Fornecida pela tela, para começar limpa a cada visita. */
@Injectable()
export class TurmasFachada {
  private readonly cliente = inject(TurmasCliente);
  readonly painel = signal<PainelTurmas | null>(null);
  readonly ocupado = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');

  atualizar() {
    return this.executar();
  }

  /** Devolve se a matrícula foi confirmada, mesmo que o painel não recarregue em seguida. */
  async entrar(codigo: string) {
    if (!conviteValido(codigo.trim())) {
      this.aviso.set('');
      this.erro.set('Confira se você copiou o código completo do convite.');
      return false;
    }
    return this.executar(() => this.cliente.entrar(codigo.trim()), 'Matrícula confirmada.');
  }

  sair(turmaId: string) {
    return this.executar(() => this.cliente.sair(turmaId), 'Você saiu da turma.');
  }

  private async executar(acao?: () => Observable<unknown>, mensagem = '') {
    if (this.ocupado()) return false;
    let concluida = false;
    this.ocupado.set(true);
    this.erro.set('');
    this.aviso.set('');
    try {
      if (acao) {
        await firstValueFrom(acao());
        concluida = true;
        this.aviso.set(mensagem);
        this.painel.set(null);
      }
      this.painel.set(await firstValueFrom(this.cliente.painel()));
    } catch (e) {
      const detalhe = (e as HttpErrorResponse).error as { message?: string; mensagem?: string } | null;
      this.erro.set(detalhe?.mensagem || detalhe?.message || 'Não foi possível atualizar as turmas. Tente novamente.');
    } finally {
      this.ocupado.set(false);
    }
    return concluida;
  }
}
