import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Notificacao } from 'src/app/interfaces/notificacao';
import { NotificacoesService } from 'src/app/service/notificacoes/notificacoes.service';

/** O máximo que o servidor devolve de uma vez. */
export const LIMITE_DA_CAIXA = 50;

/** Notificações de quem está logado. Uma só para o sino e a tela, para a leitura num aparecer no outro. */
@Injectable({ providedIn: 'root' })
export class CaixaFachada {
  private readonly service = inject(NotificacoesService);
  private readonly router = inject(Router);

  readonly naoLidas = signal(0);
  readonly notificacoes = signal<Notificacao[] | null>(null);
  readonly erro = signal(false);

  /** O sino chama ao ser criado: outra pessoa pode ter entrado na mesma aba. */
  esvaziar(): void {
    this.naoLidas.set(0);
    this.notificacoes.set(null);
    this.erro.set(false);
  }

  carregar(): void {
    this.erro.set(false);
    this.service.listar(LIMITE_DA_CAIXA).subscribe({
      next: lista => this.notificacoes.set(lista),
      error: () => this.erro.set(true),
    });
  }

  abrir(n: Notificacao): void {
    if (!n.lida) {
      this.naoLidas.update(total => Math.max(0, total - 1));
      this.notificacoes.update(lista => lista?.map(x => (x.id === n.id ? { ...x, lida: true } : x)) ?? null);
      this.service.marcarLida(n.id).subscribe({ error: () => undefined });
    }
    if (n.link) void this.router.navigateByUrl(n.link);
  }

  marcarTodas(): void {
    this.service.marcarTodasLidas().subscribe({
      next: () => {
        this.naoLidas.set(0);
        this.notificacoes.update(lista => lista?.map(n => ({ ...n, lida: true })) ?? null);
      },
      error: () => undefined,
    });
  }
}
