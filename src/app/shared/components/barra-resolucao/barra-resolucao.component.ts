import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { ModoFoco } from 'src/app/shared/modo-foco';

/** Cabeçalho reduzido de prova e simulado: saída, progresso e tempo. Enquanto está na tela, o menu e o cabeçalho somem. */
@Component({
  selector: 'app-barra-resolucao',
  imports: [RouterLink, MatButton, MatIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './barra-resolucao.component.html',
  styleUrl: './barra-resolucao.component.scss',
})
export class BarraResolucaoComponent {
  readonly respondidas = input.required<number>();
  readonly total = input.required<number>();
  /** null = sem limite de tempo */
  readonly tempo = input<string | null>(null);
  readonly urgente = input(false);
  readonly salvo = input(false);
  /** As respostas marcadas ficam guardadas para depois. */
  readonly guarda = input(true);
  readonly saida = input.required<string>();

  readonly saindo = signal(false);
  readonly percentual = computed(() => this.total() ? 100 * this.respondidas() / this.total() : 0);

  constructor() {
    const foco = inject(ModoFoco);
    foco.ativo.set(true);
    inject(DestroyRef).onDestroy(() => foco.ativo.set(false));
  }
}
