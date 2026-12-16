export interface QuestionMultipleChoice {
  id: number | string;
  statement: string;
  alternativeA: string | null;
  alternativeB: string | null;
  alternativeC: string | null;
  alternativeD: string | null;
  alternativeE: string | null;
  images: { imagem: string; contentType?: string }[];
  provaTitulo?: string | null;
  numeroQuestao?: number | null;
}

export interface QuizAnswer {
  answerCorrect: string;
  answer: string;
  result: boolean;
}

export function alternatives(question: QuestionMultipleChoice) {
  return (['A', 'B', 'C', 'D', 'E'] as const)
    .map(letter => ({ letter, text: question[`alternative${letter}`] }))
    .filter(option => option.text?.trim());
}
