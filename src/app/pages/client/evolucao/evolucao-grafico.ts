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

// O canvas não lê variáveis CSS: os valores repetem os de shared/styles/_tokens.scss. Série com contraste >= 3:1 na superfície.
const CORES = {
  claro: { serie: '#1d5fbf', superficie: '#ffffff', textoSecundario: '#54606e', grade: '#dfe3e8' },
  escuro: { serie: '#8ab4f2', superficie: '#1a2028', textoSecundario: '#a3afbd', grade: '#2f3945' },
};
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
export function graficoDoTopico(topico: TopicoEvolucao, escuro = false): ChartConfiguration<'line'> {
  const cores = escuro ? CORES.escuro : CORES.claro;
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
          borderColor: cores.serie,
          backgroundColor: cores.serie,
          borderWidth: 2,
          borderCapStyle: 'round',
          borderJoinStyle: 'round',
          pointRadius: ctx => (ctx.raw === null ? 0 : 4),
          pointHoverRadius: 6,
          pointHitRadius: 12,
          pointBorderColor: cores.superficie,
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
          borderColor: cores.textoSecundario,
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
          grid: { color: cores.grade },
          ticks: { stepSize: 50, color: cores.textoSecundario, font: FONTE, callback: valor => `${valor}%` },
        },
        x: {
          border: { color: cores.grade },
          grid: { display: false },
          ticks: { color: cores.textoSecundario, font: FONTE, maxTicksLimit: 6, maxRotation: 0 },
        },
      },
    },
  };
}

export function descreverSemana(semana: SemanaDesempenho): string {
  return `${semana.acertos} de ${semana.total} certas (${porcentagem(semana.taxa)})`;
}
