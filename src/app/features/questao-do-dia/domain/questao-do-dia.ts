import { QuestionMultipleChoice, QuizAnswer } from 'src/app/interfaces/questionMultipleChoice';

/**
 * Uma questão do quiz por dia, a mesma para todos que veem o mesmo banco, com uma tentativa por aluno.
 * `resposta` é nula enquanto o aluno não responde; depois dela, `questao` pode faltar se saiu do quiz.
 */
export interface QuestaoDoDia {
  dia: string;
  questao: QuestionMultipleChoice | null;
  resposta: QuizAnswer | null;
}

export const SEM_QUESTAO = 'Hoje não há questão do dia. Volte amanhã.';
