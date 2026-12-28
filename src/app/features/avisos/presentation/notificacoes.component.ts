import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { CaixaFachada, LIMITE_DA_CAIXA } from '../application/caixa.fachada';
import { ICONES, agruparPorDia, haQuantoTempo } from '../domain/caixa';

/** Todas as notificações, por dia, com filtro de não lidas. */
@Component({
  selector: 'app-notificacoes',
  imports: [RouterLink, MatIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notificacoes.component.html',
  styleUrl: './notificacoes.component.scss',
})
export class NotificacoesComponent {
  readonly caixa = inject(CaixaFachada);
  readonly soNaoLidas = signal(false);
  readonly grupos = computed(() => {
    const lista = this.caixa.notificacoes();
    return lista && agruparPorDia(this.soNaoLidas() ? lista.filter(n => !n.lida) : lista);
  });
  readonly noLimite = computed(() => (this.caixa.notificacoes()?.length ?? 0) >= LIMITE_DA_CAIXA);
  readonly limite = LIMITE_DA_CAIXA;
  readonly icones = ICONES;
  readonly haQuantoTempo = haQuantoTempo;

  constructor() {
    this.caixa.carregar();
  }
}
