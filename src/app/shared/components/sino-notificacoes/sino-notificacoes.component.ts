import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { EMPTY, catchError, distinctUntilChanged, fromEvent, map, merge, of, switchMap, timer } from 'rxjs';
import { Notificacao } from 'src/app/interfaces/notificacao';
import { NotificacoesService } from 'src/app/service/notificacoes/notificacoes.service';

/** Intervalo do polling da contagem. Sem WebSocket, por decisão do projeto. */
export const INTERVALO_POLLING_MS = 60_000;

const ICONES: Record<Notificacao['tipo'], string> = {
  PROVA_PUBLICADA: 'assignment',
  PROVA_PRAZO: 'schedule',
  REVISAO_PUBLICADA: 'fact_check',
  PROVA_AGENDADA: 'event',
  PROVA_INICIADA: 'play_circle',
  AMIGO_SUPEROU_PROVA: 'emoji_events',
  AMIGO_SUPEROU_SEMANA: 'leaderboard',
  PROVA_RETIRADA: 'report',
  DUELO_CONVITE: 'sports_kabaddi',
  GRUPO_MEMBROS: 'group',
  GRUPO_REMOVIDO: 'group_remove',
};

/** "agora", "há 5 min", "há 3 h", "há 2 dias". */
export function haQuantoTempo(data: string, agora = new Date()): string {
  const minutos = Math.max(0, Math.floor((agora.getTime() - new Date(data).getTime()) / 60_000));
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

/**
 * Sino da navbar do aluno. Consulta a contagem a cada minuto, só com a aba visível; a lista é buscada ao abrir o menu.
 */
@Component({
  selector: 'app-sino-notificacoes',
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sino-notificacoes.component.html',
  styleUrl: './sino-notificacoes.component.scss',
})
export class SinoNotificacoesComponent {
  private readonly service = inject(NotificacoesService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  readonly naoLidas = signal(0);
  readonly notificacoes = signal<Notificacao[] | null>(null);
  readonly erro = signal(false);
  readonly icones = ICONES;
  readonly haQuantoTempo = haQuantoTempo;

  constructor() {
    const visivel$ = merge(of(null), fromEvent(this.document, 'visibilitychange')).pipe(
      map(() => this.document.visibilityState !== 'hidden'),
      distinctUntilChanged(),
    );
    visivel$
      .pipe(
        switchMap(visivel => (visivel ? timer(0, INTERVALO_POLLING_MS) : EMPTY)),
        switchMap(() => this.service.contarNaoLidas().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(total => this.naoLidas.set(total));
  }

  get rotulo(): string {
    const total = this.naoLidas();
    if (total === 0) return 'Notificações, nenhuma nova';
    return `Notificações, ${total} ${total === 1 ? 'nova' : 'novas'}`;
  }

  abrir(): void {
    this.erro.set(false);
    this.service.listar().subscribe({
      next: lista => this.notificacoes.set(lista),
      error: () => this.erro.set(true),
    });
  }

  abrirNotificacao(n: Notificacao): void {
    if (!n.lida) {
      this.marcarLocalmente(n.id);
      this.service.marcarLida(n.id).subscribe({ error: () => {} });
    }
    if (n.link) {
      this.router.navigateByUrl(n.link);
    }
  }

  marcarTodas(): void {
    this.service.marcarTodasLidas().subscribe({
      next: () => {
        this.naoLidas.set(0);
        this.notificacoes.update(lista => lista?.map(n => ({ ...n, lida: true })) ?? null);
      },
    });
  }

  private marcarLocalmente(id: number): void {
    this.naoLidas.update(total => Math.max(0, total - 1));
    this.notificacoes.update(lista => lista?.map(n => (n.id === id ? { ...n, lida: true } : n)) ?? null);
  }
}
