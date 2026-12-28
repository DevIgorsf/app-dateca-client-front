import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PreferenciaDeAviso, SituacaoDoCelular, porAssunto, rotulosDoCelular } from '../domain/avisos';
import { AvisosCliente } from '../infrastructure/avisos.cliente';
import { PushNavegador } from '../infrastructure/push.navegador';

/** O que o aluno quer receber e as notificações no celular. Fornecida pela tela. */
@Injectable()
export class AvisosDoPerfilFachada {
  private readonly cliente = inject(AvisosCliente);
  private readonly navegador = inject(PushNavegador);
  private chave: string | null = null;

  readonly preferencias = signal<PreferenciaDeAviso[]>([]);
  readonly carregada = signal(false);
  readonly celular = signal<SituacaoDoCelular>('indisponivel');
  readonly grupos = computed(() => porAssunto(this.preferencias()));
  readonly noCelular = computed(() => rotulosDoCelular(this.preferencias()));
  readonly ocupado = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');

  carregar() {
    this.cliente.preferencias().subscribe({
      next: lista => {
        this.preferencias.set(lista);
        this.carregada.set(true);
      },
      error: () => this.erro.set('Não foi possível carregar suas preferências de aviso.'),
    });
    if (!this.navegador.suportado()) return;
    this.cliente.chave().subscribe({
      next: chave => {
        this.chave = chave;
        void this.conferirCelular();
      },
      error: () => this.celular.set('indisponivel'),
    });
  }

  alternar(item: PreferenciaDeAviso) {
    if (!item.opcional || this.ocupado()) return;
    this.ocupado.set(true);
    this.limpar();
    this.cliente.alterar(item.categoria, !item.ligada).subscribe({
      next: lista => {
        this.preferencias.set(lista);
        this.ocupado.set(false);
      },
      error: () => this.falha('Não foi possível salvar. Tente novamente.'),
    });
  }

  async ligarCelular() {
    if (!this.chave || this.ocupado()) return;
    this.ocupado.set(true);
    this.limpar();
    try {
      const inscricao = await this.navegador.inscrever(this.chave);
      if (!inscricao) {
        this.celular.set(this.navegador.permissao() === 'denied' ? 'bloqueado' : 'desligado');
        this.ocupado.set(false);
        return;
      }
      await firstValueFrom(this.cliente.inscrever(inscricao));
      this.celular.set('ligado');
      this.aviso.set('Pronto. Avisamos neste aparelho mesmo com o app fechado.');
      this.ocupado.set(false);
    } catch {
      this.falha('Não foi possível ativar as notificações neste aparelho.');
    }
  }

  async desligarCelular() {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.limpar();
    try {
      const endereco = await this.navegador.cancelar();
      if (endereco) await firstValueFrom(this.cliente.cancelar(endereco));
      this.celular.set('desligado');
      this.aviso.set('Notificações desligadas neste aparelho.');
      this.ocupado.set(false);
    } catch {
      this.falha('Não foi possível desligar as notificações neste aparelho.');
    }
  }

  /** Já inscrito: reenvia a inscrição, que o navegador pode ter trocado, para o servidor continuar alcançando o aparelho. */
  private async conferirCelular() {
    if (!this.chave) {
      this.celular.set('indisponivel');
      return;
    }
    if (this.navegador.permissao() === 'denied') {
      this.celular.set('bloqueado');
      return;
    }
    try {
      const atual = await this.navegador.atual();
      this.celular.set(atual ? 'ligado' : 'desligado');
      if (atual) this.cliente.inscrever(atual).subscribe({ error: () => undefined });
    } catch {
      this.celular.set('desligado');
    }
  }

  private limpar() {
    this.erro.set('');
    this.aviso.set('');
  }

  private falha(mensagem: string) {
    this.erro.set(mensagem);
    this.ocupado.set(false);
  }
}
