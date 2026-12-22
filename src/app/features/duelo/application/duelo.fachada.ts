import type { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { FriendDTO, FriendshipService } from 'src/app/service/friendship/friendship.service';
import { ATUALIZACAO_MS, Duelo, terminado } from '../domain/duelo';
import { DueloCliente } from '../infrastructure/duelo.cliente';

const AMIGOS = 100;

/**
 * O duelo ao vivo do aluno. `acompanhar` consulta a API a cada segundo e conta o tempo da fase entre as consultas;
 * `verificar` consulta uma vez, para o aviso no início. Fornecida pela tela, que para a consulta ao sair.
 */
@Injectable()
export class DueloFachada {
  private readonly cliente = inject(DueloCliente);
  private readonly amizades = inject(FriendshipService);
  readonly duelo = signal<Duelo | null>(null);
  readonly carregado = signal(false);
  readonly enviando = signal(false);
  readonly erro = signal('');
  readonly amigos = signal<FriendDTO[] | null>(null);
  private readonly recebidoEm = signal(Date.now());
  private readonly agora = signal(Date.now());
  /** Tempo da fase atual, contado no aparelho entre uma consulta e outra. */
  readonly restanteMs = computed(() => {
    const ms = this.duelo()?.restanteMs;
    return ms == null ? null : Math.max(0, ms - (this.agora() - this.recebidoEm()));
  });
  private consulta?: ReturnType<typeof setInterval>;
  private relogio?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.parar());
  }

  verificar() {
    this.consultar();
  }

  acompanhar() {
    this.parar();
    this.consultar();
    this.consulta = setInterval(() => this.consultar(), ATUALIZACAO_MS);
    this.relogio = setInterval(() => this.agora.set(Date.now()), 250);
  }

  carregarAmigos() {
    this.amizades.getFriends(0, AMIGOS).subscribe({
      next: pagina => this.amigos.set(pagina?.content ?? []),
      error: () => this.amigos.set([]),
    });
  }

  desafiar(amigo: string, questoes: number) {
    this.enviar(this.cliente.desafiar(amigo, questoes));
  }

  aceitar() {
    const d = this.duelo();
    if (d) this.enviar(this.cliente.aceitar(d.id));
  }

  recusar() {
    const d = this.duelo();
    if (d) this.enviar(this.cliente.recusar(d.id));
  }

  cancelar() {
    const d = this.duelo();
    if (d) this.enviar(this.cliente.cancelar(d.id));
  }

  responder(alternativa: string) {
    const d = this.duelo();
    if (!d || d.fase !== 'PERGUNTA' || d.minhaResposta) return;
    this.enviar(this.cliente.responder(d.id, d.numero, alternativa));
  }

  /** Volta à escolha do amigo depois de um duelo terminado. */
  novo() {
    if (terminado(this.duelo())) this.duelo.set(null);
  }

  private enviar(pedido: Observable<Duelo>) {
    if (this.enviando()) return;
    this.enviando.set(true);
    this.erro.set('');
    pedido.subscribe({
      next: d => {
        this.receber(d);
        this.enviando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.erro.set([400, 403, 404, 409].includes(e.status) && e.error?.message ? e.error.message
          : 'Não foi possível falar com o servidor. Tente de novo.');
        this.consultar();
      },
    });
  }

  private consultar() {
    if (this.enviando()) return;
    this.cliente.atual().subscribe({
      next: d => {
        const anterior = this.duelo();
        // Mudou de questão ou de fase: o aviso da anterior não vale mais.
        if (d?.numero !== anterior?.numero || d?.fase !== anterior?.fase) this.erro.set('');
        // Depois de "Novo duelo", o terminado que a API ainda mostra não volta para a tela.
        if (!(anterior === null && this.carregado() && d && terminado(d))) this.receber(d);
        this.carregado.set(true);
      },
      error: () => this.carregado.set(true),
    });
  }

  private receber(d: Duelo | null) {
    this.duelo.set(d);
    this.recebidoEm.set(Date.now());
    this.agora.set(Date.now());
  }

  private parar() {
    if (this.consulta) clearInterval(this.consulta);
    if (this.relogio) clearInterval(this.relogio);
    this.consulta = this.relogio = undefined;
  }
}
