import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ProvaAlternative, ProvaQuestaoAluno } from 'src/app/interfaces/prova';
import { ReportarErroComponent } from 'src/app/features/chamados/presentation/reportar-erro.component';
import { MatIcon } from '@angular/material/icon';
import { FiguraComponent } from '../figura/figura.component';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';

export interface CorrecaoQuestao {
  correctAnswer: ProvaAlternative | null;
  correta: boolean | null;
  comment: string | null;
}

const LETRAS: ProvaAlternative[] = ['A', 'B', 'C', 'D', 'E'];

/** Enunciado, figuras e alternativas de uma questão, com a correção quando houver. Usado em provas e simulados. */
@Component({
  selector: 'app-questao-alternativas',
  imports: [FiguraComponent, MatIcon, ReportarErroComponent, TextoCorridoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './questao-alternativas.component.html',
  styleUrl: './questao-alternativas.component.scss',
})
export class QuestaoAlternativasComponent {
  readonly questao = input.required<ProvaQuestaoAluno>();
  readonly grupoAnterior = input<string | null>(null);
  readonly pergunta = computed(() => {
    const { statement, sharedText } = this.questao();
    const prefixo = sharedText ? sharedText.text + '\n\n' : '';
    return prefixo && statement.startsWith(prefixo) ? statement.slice(prefixo.length) : statement;
  });
  readonly numero = input.required<number>();
  readonly escolha = input<ProvaAlternative | null | undefined>(null);
  readonly desabilitada = input(false);
  readonly correcao = input<CorrecaoQuestao | null>(null);
  /** Texto curto acima do enunciado, como a prova de origem no simulado. */
  readonly detalhe = input<string | null>(null);
  readonly marcar = output<ProvaAlternative>();

  readonly alternativas = computed(() => {
    const questao = this.questao();
    return LETRAS
      .map(letra => ({ letra, texto: questao[`alternative${letra}`] }))
      .filter((alternativa): alternativa is { letra: ProvaAlternative; texto: string } => !!alternativa.texto);
  });
}
