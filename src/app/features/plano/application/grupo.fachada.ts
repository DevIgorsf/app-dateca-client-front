import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { ConviteDoGrupo, MeuGrupo, normalizarCodigo } from '../domain/grupo';
import { GrupoCliente } from '../infrastructure/grupo.cliente';

/** O grupo do plano do aluno: titular compartilha, colega entra pelo código. Fornecida pela tela. */
@Injectable()
export class GrupoFachada {
  private readonly cliente = inject(GrupoCliente);

  readonly grupo = signal<MeuGrupo | null>(null);
  readonly convite = signal<ConviteDoGrupo | null>(null);
  readonly carregando = signal(false);
  readonly ocupado = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');

  /** @param codigo o do link de convite, mostrado a quem ainda não tem grupo */
  async carregar(codigo?: string | null) {
    this.carregando.set(true);
    this.erro.set('');
    try {
      const grupo = await firstValueFrom(this.cliente.meu());
      this.grupo.set(grupo ?? null);
      const doLink = normalizarCodigo(codigo);
      if (!grupo && doLink) {
        try {
          this.convite.set(await firstValueFrom(this.cliente.convite(doLink)));
        } catch {
          this.erro.set('Este link de grupo não vale mais. Peça o link atual a quem convidou você.');
        }
      }
    } catch {
      this.erro.set('Não foi possível consultar o seu grupo. Tente novamente.');
    } finally {
      this.carregando.set(false);
    }
  }

  async entrar(texto: string): Promise<boolean> {
    const codigo = normalizarCodigo(texto);
    if (!codigo) {
      this.aviso.set('');
      this.erro.set('Confira o código: ele tem 8 letras e números, como ABCD-EFGH.');
      return false;
    }
    const grupo = await this.executar(this.cliente.entrar(codigo), 'Você entrou no grupo. Os benefícios já valem para você.');
    if (grupo === undefined) return false;
    this.grupo.set(grupo);
    this.convite.set(null);
    return true;
  }

  async sair(): Promise<boolean> {
    const feito = await this.executar(this.cliente.sair(), 'Você saiu do grupo.');
    if (feito === undefined) return false;
    this.grupo.set(null);
    return true;
  }

  async remover(conta: number, nome: string): Promise<boolean> {
    const grupo = await this.executar(this.cliente.remover(conta), `${nome} saiu do grupo. A vaga está livre.`);
    if (grupo === undefined) return false;
    this.grupo.set(grupo);
    return true;
  }

  async novoCodigo(): Promise<boolean> {
    const grupo = await this.executar(this.cliente.novoCodigo(), 'Código novo gerado. O anterior não vale mais.');
    if (grupo === undefined) return false;
    this.grupo.set(grupo);
    return true;
  }

  informar(aviso: string, erro = '') {
    this.aviso.set(aviso);
    this.erro.set(erro);
  }

  /** @return undefined se a operação falhou */
  private async executar<T>(pedido: Observable<T>, sucesso: string): Promise<T | undefined> {
    this.ocupado.set(true);
    this.erro.set('');
    this.aviso.set('');
    try {
      const resposta = await firstValueFrom(pedido, { defaultValue: undefined as T });
      this.aviso.set(sucesso);
      return resposta ?? (null as T);
    } catch (e) {
      const mensagem = e instanceof HttpErrorResponse && e.status === 409 ? e.error?.message : null;
      this.erro.set(mensagem || 'Não foi possível concluir. Tente novamente.');
      return undefined;
    } finally {
      this.ocupado.set(false);
    }
  }
}
