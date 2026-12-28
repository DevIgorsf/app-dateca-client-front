import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { VERSAO_DO_APP } from 'src/app/service/telemetria';
import { Chamado, DadosTecnicos, NovoChamado, QuestaoDoChamado, ResumoDoChamado } from '../domain/chamados';
import { ChamadosCliente } from '../infrastructure/chamados.cliente';

const POR_PAGINA = 20;

/** Chamados de quem está logado. Fornecida por cada tela. Numa falha de envio, a tela mantém o que foi digitado. */
@Injectable()
export class ChamadosFachada {
  private readonly cliente = inject(ChamadosCliente);

  readonly lista = signal<ResumoDoChamado[] | null>(null);
  readonly total = signal(0);
  readonly recentes = signal<QuestaoDoChamado[] | null>(null);
  readonly recentesFalharam = signal(false);
  readonly chamado = signal<Chamado | null>(null);
  readonly carregando = signal(false);
  readonly erroAoCarregar = signal('');
  readonly enviando = signal(false);
  readonly erro = signal('');

  /** O que acompanha um problema na plataforma. Mostrado ao aluno antes do envio. */
  dadosTecnicos(rota: string | null): DadosTecnicos {
    return { rota, navegador: navigator.userAgent, tela: `${window.innerWidth}x${window.innerHeight}`, versaoApp: VERSAO_DO_APP };
  }

  async listar(mais = false) {
    const atual = mais ? this.lista() ?? [] : [];
    const resposta = await this.carregar(this.cliente.listar(Math.floor(atual.length / POR_PAGINA), POR_PAGINA),
      'Não foi possível carregar seus chamados.');
    if (!resposta) return;
    const conhecidos = new Set(atual.map(c => c.id));
    this.lista.set([...atual, ...resposta.content.filter(c => !conhecidos.has(c.id))]);
    this.total.set(resposta.totalElements);
  }

  async buscarRecentes() {
    if (this.recentes()) return;
    this.recentesFalharam.set(false);
    try {
      this.recentes.set(await firstValueFrom(this.cliente.questoesRecentes()));
    } catch {
      this.recentesFalharam.set(true);
    }
  }

  async abrirDetalhe(id: number) {
    const chamado = await this.carregar(this.cliente.detalhe(id), 'Não foi possível abrir este chamado.');
    if (chamado) this.chamado.set(chamado);
  }

  /** Consulta periódica: uma falha não tira a conversa da tela. */
  async atualizar(id: number) {
    if (this.enviando()) return;
    try {
      const chamado = await firstValueFrom(this.cliente.detalhe(id));
      if (!this.enviando()) this.chamado.set(chamado);
    } catch {
      // A próxima consulta tenta de novo.
    }
  }

  /** @return o número do chamado, ou nulo se o envio falhou */
  abrir(chamado: NovoChamado, imagens: File[] = []): Promise<number | null> {
    return this.enviar(this.cliente.abrir(chamado, imagens));
  }

  async responder(id: number, texto: string, imagens: File[], reabrindo: boolean): Promise<boolean> {
    const chamado = await this.enviar(reabrindo
      ? this.cliente.reabrir(id, texto, imagens) : this.cliente.responder(id, texto, imagens));
    if (chamado) this.chamado.set(chamado);
    return !!chamado;
  }

  imagem(chamado: number, anexo: number): Promise<Blob> {
    return firstValueFrom(this.cliente.anexo(chamado, anexo));
  }

  private async carregar<T>(pedido: Observable<T>, falha: string): Promise<T | null> {
    this.carregando.set(true);
    this.erroAoCarregar.set('');
    try {
      return await firstValueFrom(pedido);
    } catch (e) {
      this.erroAoCarregar.set(e instanceof HttpErrorResponse && e.status === 404 ? 'Chamado não encontrado.' : falha);
      return null;
    } finally {
      this.carregando.set(false);
    }
  }

  private async enviar<T>(pedido: Observable<T>): Promise<T | null> {
    if (this.enviando()) return null;
    this.enviando.set(true);
    this.erro.set('');
    try {
      return await firstValueFrom(pedido);
    } catch (e) {
      this.erro.set(mensagem(e));
      return null;
    } finally {
      this.enviando.set(false);
    }
  }
}

function mensagem(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 413) return 'As imagens passaram do tamanho aceito. Envie imagens menores.';
    if ([400, 403, 404, 409, 429].includes(e.status) && e.error?.message) return e.error.message;
  }
  return 'Não foi possível enviar. O que você escreveu continua aqui. Tente novamente.';
}
