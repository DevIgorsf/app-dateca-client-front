import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { alternatives } from 'src/app/interfaces/questionMultipleChoice';
import { QuestaoDoDiaFachada } from '../application/questao-do-dia.fachada';
import { ReportarErroComponent } from 'src/app/features/chamados/presentation/reportar-erro.component';
import { FiguraComponent } from 'src/app/shared/components/figura/figura.component';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';

/** Cartão do início: responder a questão do dia ou ver a correção. Some quando não há questão. */
@Component({
  imports: [FiguraComponent, ReportarErroComponent, TextoCorridoPipe],
  selector: 'app-questao-do-dia',
  providers: [QuestaoDoDiaFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!fachada.indisponivel() && fachada.dia(); as d) {
      <section aria-labelledby="titulo-questao-do-dia">
        <h2 id="titulo-questao-do-dia">Questão do dia</h2>
        @if (d.questao; as q) {
          @if (q.provaTitulo) {
            <small>{{ q.provaTitulo }}{{ q.numeroQuestao ? ' · questão ' + q.numeroQuestao : '' }}</small>
          }
          <p class="enunciado">{{ q.statement | textoCorrido }}</p>
          @for (imagem of imagens(); track $index) {
            <app-figura [src]="imagem" alt="imagem da questão" />
          }
          <fieldset>
            <legend>Alternativas</legend>
            @for (opcao of opcoes(); track opcao.letter) {
              <label [class.certa]="d.resposta?.answerCorrect === opcao.letter"
                [class.errada]="d.resposta && !d.resposta.result && d.resposta.answer === opcao.letter">
                <input type="radio" name="questao-do-dia" [disabled]="!!d.resposta || fachada.enviando()" [value]="opcao.letter"
                  [checked]="(d.resposta?.answer ?? escolha()) === opcao.letter" (change)="escolha.set(opcao.letter)" />
                <span class="letra">{{ opcao.letter }}</span>
                <span class="texto">{{ opcao.text | textoCorrido }}
                  @for (imagem of opcao.images; track $index) {
                    <app-figura [src]="imagem" [alt]="'figura da alternativa ' + opcao.letter" />
                  }
                  @if (d.resposta && d.resposta.answerCorrect === opcao.letter) { <strong class="estado">✓ Alternativa correta</strong> }
                  @else if (d.resposta && d.resposta.answer === opcao.letter) { <strong class="estado">✕ Sua resposta, incorreta</strong> }
                </span>
              </label>
            }
          </fieldset>
        }
        @if (d.resposta; as r) {
          <p role="status" class="resultado" [class.acertou]="r.result">
            {{ r.result ? 'Você acertou! Volte amanhã para a próxima.' : 'Não foi dessa vez. A resposta certa é ' + r.answerCorrect + '.' }}
          </p>
          @if (d.questao; as q) { <app-reportar-erro [questao]="q.id" [comGabarito]="true" /> }
          @if (r.comment) { <p class="comentario">{{ r.comment }}</p> }
        } @else {
          @if (fachada.erro()) { <p role="alert">{{ fachada.erro() }}</p> }
          <button type="button" [disabled]="!escolha() || fachada.enviando()" (click)="fachada.responder(escolha())">
            {{ fachada.enviando() ? 'Enviando…' : 'Responder' }}
          </button>
          @if (d.questao; as q) { <app-reportar-erro [questao]="q.id" /> }
          <small>Uma tentativa por dia. Vale pontos e conta na sequência.</small>
        }
      </section>
    }
  `,
  styles: `
    section { margin:0 0 1.25rem; padding:1.1rem 1.25rem; border:1px solid var(--app-border); border-radius:var(--app-radius); background:var(--app-surface); overflow-wrap:anywhere }
    h2 { font-size:1.1rem; margin:0 0 .4rem }
    small { display:block; opacity:.8; margin:.25rem 0 }
    .enunciado { white-space:pre-line; margin:.5rem 0 .75rem }
    .enunciado, .texto { max-width:var(--app-leitura-largura); font-size:var(--app-leitura-tamanho); line-height:var(--app-leitura-linha) }
    app-figura { max-width:44rem }
    .estado { display:block; font-size:.875rem }
    .certa .estado { color:var(--app-success) }
    .errada .estado { color:var(--app-danger) }
    label:has(input:checked):not(.certa, .errada) { border-color:var(--app-brand); background:var(--app-brand-soft) }
    fieldset { border:0; margin:0; padding:0; display:grid; gap:.4rem }
    legend { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0) }
    label { display:flex; gap:.6rem; align-items:flex-start; padding:.55rem .75rem; border:1px solid var(--app-border-strong); border-radius:var(--app-radius-sm); cursor:pointer }
    label.certa { border-color:var(--app-success); background:var(--app-success-soft) }
    label.errada { border-color:var(--app-danger); background:var(--app-danger-soft) }
    input { margin-top:.2rem }
    .letra { font-weight:700 }
    .resultado { font-weight:600; margin:.75rem 0 .25rem; color:var(--app-danger) }
    .resultado.acertou { color:var(--app-success) }
    .comentario { margin:.25rem 0 0; white-space:pre-line }
    button { margin-top:.75rem; padding:.5rem 1.1rem; border-radius:var(--app-radius-sm); border:1px solid var(--app-brand); background:var(--app-brand); color:var(--app-brand-contrast); font:inherit; cursor:pointer }
    button:disabled { opacity:.55; cursor:default }
  `,
})
export class QuestaoDoDiaComponent {
  readonly fachada = inject(QuestaoDoDiaFachada);
  readonly escolha = signal('');
  readonly opcoes = computed(() => {
    const questao = this.fachada.dia()?.questao;
    return questao ? alternatives(questao) : [];
  });
  readonly imagens = computed(() => (this.fachada.dia()?.questao?.images ?? [])
    .filter(i => !i.alternativeLabel).map(i => `data:${i.contentType || 'image/jpeg'};base64,${i.imagem}`));

  constructor() {
    this.fachada.carregar();
  }
}
