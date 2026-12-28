import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { alternatives } from 'src/app/interfaces/questionMultipleChoice';
import { DueloFachada } from '../application/duelo.fachada';
import { TAMANHOS, minutosESegundos, terminado } from '../domain/duelo';
import { FiguraComponent } from 'src/app/shared/components/figura/figura.component';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';

/** Duelo ao vivo com um amigo: escolher, convidar, responder ao mesmo tempo e ver quem venceu. */
@Component({
  selector: 'app-duelo',
  imports: [FiguraComponent, TextoCorridoPipe, RouterLink],
  providers: [DueloFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './duelo.component.html',
  styleUrl: './duelo.component.scss',
})
export class DueloComponent {
  readonly fachada = inject(DueloFachada);
  readonly tamanhos = TAMANHOS;
  readonly tamanho = signal<number>(5);
  readonly escolhendo = computed(() => terminado(this.fachada.duelo()));
  readonly opcoes = computed(() => {
    const questao = this.fachada.duelo()?.questao;
    return questao ? alternatives(questao) : [];
  });
  readonly imagens = computed(() => (this.fachada.duelo()?.questao?.images ?? [])
    .filter(i => !i.alternativeLabel).map(i => `data:${i.contentType || 'image/jpeg'};base64,${i.imagem}`));
  readonly segundos = computed(() => Math.ceil((this.fachada.restanteMs() ?? 0) / 1000));
  /** Fração do tempo da pergunta que ainda resta, para a barra. */
  readonly barra = computed(() => Math.min(100, ((this.fachada.restanteMs() ?? 0) / 20_000) * 100));
  readonly relogio = minutosESegundos;

  constructor() {
    this.fachada.acompanhar();
    this.fachada.carregarAmigos();
  }

  revanche() {
    const d = this.fachada.duelo();
    if (d) this.fachada.desafiar(d.oponente.id, d.total);
  }
}
