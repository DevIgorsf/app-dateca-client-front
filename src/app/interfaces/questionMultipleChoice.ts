export interface QuestionMultipleChoice {
  id: number | string;
  statement: string;
  alternativeA: string | null;
  alternativeB: string | null;
  alternativeC: string | null;
  alternativeD: string | null;
  alternativeE: string | null;
  images: { imagem: string; contentType?: string; alternativeLabel?: string | null }[];
  provaTitulo?: string | null;
  numeroQuestao?: number | null;
}

export interface QuizAnswer {
  comment?: string | null;
  answerCorrect: string;
  answer: string;
  result: boolean;
}

export function alternatives(question: QuestionMultipleChoice) {
  return (['A', 'B', 'C', 'D', 'E'] as const)
    .map(letter => ({ letter, text: question[`alternative${letter}`],
      images: (question.images ?? []).filter(i => i.alternativeLabel === letter)
        .map(i => `data:${i.contentType || 'image/jpeg'};base64,${i.imagem}`) }))
    .filter(option => option.text?.trim());
}
