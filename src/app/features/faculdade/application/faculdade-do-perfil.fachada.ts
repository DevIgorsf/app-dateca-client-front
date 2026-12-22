import type { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { EscolhaDeFaculdade, Faculdade, SugestaoDeFaculdade } from '../domain/faculdade';
import { FaculdadeCliente } from '../infrastructure/faculdade.cliente';

/** A faculdade no perfil do aluno: escolher do catálogo, sugerir outra ou remover. Fornecida pela tela. */
@Injectable()
export class FaculdadeDoPerfilFachada {
  private readonly cliente = inject(FaculdadeCliente);
  readonly escolha = signal<Faculdade | null>(null);
  readonly carregada = signal(false);
  /** Não carregou: a seção some, como para quem não é aluno. */
  readonly indisponivel = signal(false);
  readonly resultados = signal<Faculdade[] | null>(null);
  readonly buscando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');

  carregar() {
    this.cliente.minha().subscribe({
      next: e => {
        this.escolha.set(e.faculdade);
        this.carregada.set(true);
      },
      error: () => this.indisponivel.set(true),
    });
  }

  buscar(texto: string) {
    this.buscando.set(true);
    this.erro.set('');
    this.cliente.buscar(texto.trim()).subscribe({
      next: lista => {
        this.resultados.set(lista);
        this.buscando.set(false);
      },
      error: () => {
        this.buscando.set(false);
        this.erro.set('Não foi possível buscar as faculdades. Tente novamente.');
      },
    });
  }

  escolher(faculdade: Faculdade) {
    this.gravar(this.cliente.escolher(faculdade.id), 'Faculdade salva.');
  }

  sugerir(sugestao: SugestaoDeFaculdade) {
    this.gravar(this.cliente.sugerir(sugestao), '');
  }

  remover() {
    this.gravar(this.cliente.sair(), 'Faculdade removida do perfil.');
  }

  private gravar(pedido: Observable<EscolhaDeFaculdade>, mensagem: string) {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.erro.set('');
    this.aviso.set('');
    pedido.subscribe({
      next: e => {
        this.escolha.set(e.faculdade);
        this.resultados.set(null);
        this.salvando.set(false);
        this.aviso.set(e.faculdade && !e.faculdade.aprovada
          ? 'Sugestão enviada. Sua faculdade entra no placar quando a equipe do DATECA aprovar.' : mensagem);
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        this.erro.set(e.status === 400 && e.error?.message ? e.error.message
          : e.status === 404 ? 'Esta faculdade não está mais no catálogo. Busque de novo.'
          : 'Não foi possível salvar a faculdade. Tente novamente.');
      },
    });
  }
}
