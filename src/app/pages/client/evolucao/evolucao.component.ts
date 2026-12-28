import { ThemeService } from 'src/app/shared/auth-layout/theme.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { Evolucao, Tendencia, TopicoEvolucao } from 'src/app/interfaces/desempenho';
import { DesempenhoService } from 'src/app/service/desempenho/desempenho.service';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';
import {
  descreverSemana,
  formatarSemana,
  graficoDoTopico,
  porcentagem,
  provideGraficosEvolucao,
  TAXA_REFERENCIA,
} from './evolucao-grafico';

const TOPICOS_INICIAIS = 9;
/** Respostas para um tópico poder virar ponto fraco (mesmo valor do backend). */
const MINIMO_POR_TOPICO = 5;

const TENDENCIAS: Record<Tendencia, { icone: string; rotulo: string }> = {
  SUBINDO: { icone: 'trending_up', rotulo: 'Subindo' },
  ESTAVEL: { icone: 'trending_flat', rotulo: 'Estável' },
  CAINDO: { icone: 'trending_down', rotulo: 'Caindo' },
  INSUFICIENTE: { icone: 'more_horiz', rotulo: 'Poucos dados' },
};

@Component({
  selector: 'app-evolucao',
  imports: [RouterLink, MatButtonModule, MatIconModule, BaseChartDirective, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // No componente (e não na rota) para o Chart.js ficar só no chunk desta página.
  providers: [provideGraficosEvolucao()],
  templateUrl: './evolucao.component.html',
  styleUrl: './evolucao.component.scss',
})
export class EvolucaoComponent {
  private readonly tema = inject(ThemeService);
  private readonly service = inject(DesempenhoService);

  readonly periodos = [4, 8, 12, 26];
  readonly referencia = TAXA_REFERENCIA;
  readonly semanas = signal(12);
  readonly atual = signal(false);
  readonly filtroTopico = signal('');
  readonly filtrados = computed(() => {
    const lista = this.evolucao()?.topicos ?? [];
    return this.filtroTopico() ? lista.filter(t => t.topico === this.filtroTopico()) : lista;
  });
  readonly evolucao = signal<Evolucao | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal(false);
  readonly mostrarTodos = signal(false);

  readonly topicosVisiveis = computed(() => {
    const topicos = this.filtrados();
    return this.mostrarTodos() ? topicos : topicos.slice(0, TOPICOS_INICIAIS);
  });
  readonly ocultos = computed(() => this.filtrados().length - this.topicosVisiveis().length);
  /** Sem nenhum tópico com respostas bastantes, não dá para dizer que está tudo bem. */
  readonly avaliavel = computed(() => (this.evolucao()?.topicos ?? []).some(t => t.total >= MINIMO_POR_TOPICO));
  /** Recalculado só quando os dados mudam, não a cada detecção de mudanças. */
  readonly graficos = computed(() =>
    new Map((this.evolucao()?.topicos ?? []).map(t => [t.topico, graficoDoTopico(t, this.tema.darkMode())] as const)));

  readonly porcentagem = porcentagem;
  readonly formatarSemana = formatarSemana;
  readonly descreverSemana = descreverSemana;

  constructor() {
    this.carregar();
  }

  mudarPeriodo(valor: string): void {
    this.semanas.set(Number(valor));
    this.carregar();
  }

  tendencia(valor: Tendencia) {
    return TENDENCIAS[valor];
  }

  variacao(topico: TopicoEvolucao): string {
    if (topico.variacao === null) return '';
    const pontos = Math.round(topico.variacao * 100);
    return `${pontos > 0 ? '+' : ''}${pontos} p.p.`;
  }

  carregar(): void {
    this.filtroTopico.set('');
    this.carregando.set(true);
    this.erro.set(false);
    this.service.evolucao(this.semanas(), this.atual()).subscribe({
      next: evolucao => {
        this.evolucao.set(evolucao);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }
}
