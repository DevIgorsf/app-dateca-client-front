import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { EMPTY, catchError, distinctUntilChanged, fromEvent, map, merge, of, switchMap, timer } from 'rxjs';
import { Notificacao } from 'src/app/interfaces/notificacao';
import { CaixaFachada } from 'src/app/features/avisos/application/caixa.fachada';
import { ICONES, haQuantoTempo } from 'src/app/features/avisos/domain/caixa';
import { NotificacoesService } from 'src/app/service/notificacoes/notificacoes.service';

/** Intervalo do polling da contagem. Sem WebSocket, por decisão do projeto. */
export const INTERVALO_POLLING_MS = 60_000;

/** Quantas aparecem no sino; as demais ficam na tela de notificações. */
const NO_SINO = 5;

/**
 * Sino da navbar do aluno. Consulta a contagem a cada minuto, só com a aba visível; a lista é buscada ao abrir o menu.
 */
@Component({
  selector: 'app-sino-notificacoes',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatMenuModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sino-notificacoes.component.html',
  styleUrl: './sino-notificacoes.component.scss',
})
export class SinoNotificacoesComponent {
  private readonly service = inject(NotificacoesService);
  private readonly caixa = inject(CaixaFachada);
  private readonly document = inject(DOCUMENT);

  readonly naoLidas = this.caixa.naoLidas;
  readonly erro = this.caixa.erro;
  readonly recentes = computed(() => this.caixa.notificacoes()?.slice(0, NO_SINO) ?? null);
  readonly icones = ICONES;
  readonly haQuantoTempo = haQuantoTempo;

  constructor() {
    this.caixa.esvaziar();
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
    this.caixa.carregar();
  }

  abrirNotificacao(n: Notificacao): void {
    this.caixa.abrir(n);
  }

  marcarTodas(): void {
    this.caixa.marcarTodas();
  }
}
