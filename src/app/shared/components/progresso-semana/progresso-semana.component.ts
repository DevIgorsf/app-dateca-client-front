import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MetaSemanal, SequenciaEstudo } from 'src/app/interfaces/progresso';

/** Sequência de dias de estudo e barra da meta semanal. Usado no painel e na página de progresso. */
@Component({
  selector: 'app-progresso-semana',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progresso-semana.component.html',
  styleUrl: './progresso-semana.component.scss',
})
export class ProgressoSemanaComponent {
  readonly sequencia = input.required<SequenciaEstudo>();
  readonly meta = input.required<MetaSemanal>();

  /** 0 a 100; passa da meta, a barra fica cheia. */
  readonly percentual = computed(() => {
    const meta = this.meta();
    return Math.min(100, Math.round((meta.feitas / meta.questoes) * 100));
  });
  readonly batida = computed(() => this.meta().feitas >= this.meta().questoes);

  readonly textoSequencia = computed(() => {
    const s = this.sequencia();
    if (s.atual === 0) return s.melhor > 0 ? 'Responda uma questão hoje para começar outra sequência.' : 'Responda uma questão hoje para começar.';
    if (!s.estudouHoje) return 'Estude hoje para não perder a sequência.';
    return 'Você já estudou hoje.';
  });

  /** Folgas: a cada 7 dias estudados o aluno ganha uma, até 2, e um dia sem estudo gasta uma sozinho. */
  readonly textoFolga = computed(() => {
    const s = this.sequencia();
    if (s.atual === 0) return null;
    const folgas = s.folgas ?? 0;
    const partes: string[] = [];
    if (s.folgaUsadaEm) partes.push(`Uma folga cobriu ${diaEMes(s.folgaUsadaEm)}.`);
    if (folgas > 0) partes.push(folgas === 1 ? '1 folga guardada.' : `${folgas} folgas guardadas.`);
    else partes.push('A cada 7 dias estudados, você ganha uma folga.');
    return partes.join(' ');
  });
}

/** yyyy-MM-dd para dd/MM. */
function diaEMes(dia: string): string {
  const [, mes, d] = dia.split('-');
  return `${d}/${mes}`;
}
