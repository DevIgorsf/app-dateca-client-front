import {
  CategoryScale,
  ChartConfiguration,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { provideCharts } from 'ng2-charts';
import { SemanaDesempenho, TopicoEvolucao } from 'src/app/interfaces/desempenho';

/** Registra só o que o gráfico de linha usa, em vez de `withDefaultRegisterables()`. */
export function provideGraficosEvolucao() {
  return provideCharts({
    registerables: [LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip],
  });
}

/** Limite abaixo do qual um tópico vira ponto fraco (mesmo valor do backend). */
export const TAXA_REFERENCIA = 70;

// Slot 1 da paleta categórica, validado contra a superfície branca (contraste >= 3:1).
const SERIE = '#257de0';
const SUPERFICIE = '#ffffff';
const TEXTO_SECUNDARIO = '#666666';
const GRADE = '#eceff3';
const FONTE = { family: 'Roboto, sans-serif', size: 12 };

export function formatarSemana(inicio: string): string {
  const [, mes, dia] = inicio.split('-');
  return `${dia}/${mes}`;
}

export function porcentagem(taxa: number | null): string {
  return taxa === null ? '—' : `${Math.round(taxa * 100)}%`;
}

/**
 * Uma série por tópico (small multiples): sem legenda, cor única. Semanas sem resposta ficam sem ponto e o
 * trecho que as atravessa é tracejado, para não fingir um dado que não existe.
 */
export function graficoDoTopico(topico: TopicoEvolucao): ChartConfiguration<'line'> {
  const semanas = topico.semanas;
  const valores = semanas.map(s => (s.taxa === null ? null : Math.round(s.taxa * 100)));

  return {
    type: 'line',
    data: {
      labels: semanas.map(s => formatarSemana(s.inicio)),
      datasets: [
        {
          label: topico.topico,
          data: valores,
          borderColor: SERIE,
          backgroundColor: SERIE,
          borderWidth: 2,
          borderCapStyle: 'round',
          borderJoinStyle: 'round',
          pointRadius: ctx => (ctx.raw === null ? 0 : 4),
          pointHoverRadius: 6,
          pointHitRadius: 12,
          pointBorderColor: SUPERFICIE,
          pointBorderWidth: 2,
          spanGaps: true,
          tension: 0,
          segment: {
            // Com spanGaps, o trecho que atravessa uma semana sem dado tem um ponto "skip" numa das pontas.
            // Trecho contínuo devolve [] e não undefined: com undefined o canvas herda o tracejado da referência.
            borderDash: ctx => (ctx.p0.skip || ctx.p1.skip ? [6, 4] : []),
          },
        },
        {
          label: `Referência de ${TAXA_REFERENCIA}%`,
          data: semanas.map(() => TAXA_REFERENCIA),
          borderColor: TEXTO_SECUNDARIO,
          borderWidth: 1.5,
          borderDash: [6, 4],
          pointRadius: 0,
          pointHitRadius: 0,
          pointHoverRadius: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          filter: item => item.datasetIndex === 0 && item.raw !== null,
          displayColors: false,
          titleFont: FONTE,
          bodyFont: FONTE,
          callbacks: {
            title: itens => `Semana de ${itens[0]?.label ?? ''}`,
            label: item => descreverSemana(semanas[item.dataIndex]),
          },
        },
      },
      scales: {
        y: {
          min: 0,
          max: 100,
          border: { display: false },
          grid: { color: GRADE },
          ticks: { stepSize: 50, color: TEXTO_SECUNDARIO, font: FONTE, callback: valor => `${valor}%` },
        },
        x: {
          border: { color: GRADE },
          grid: { display: false },
          ticks: { color: TEXTO_SECUNDARIO, font: FONTE, maxTicksLimit: 6, maxRotation: 0 },
        },
      },
    },
  };
}

export function descreverSemana(semana: SemanaDesempenho): string {
  return `${semana.acertos} de ${semana.total} certas (${porcentagem(semana.taxa)})`;
}
