import type { ProvaAlternative, TentativaProva } from 'src/app/interfaces/prova';

/** Alternativa marcada em cada questão, pelo id da questão. */
export type Escolhas = Record<string, ProvaAlternative>;

/** Respostas que o servidor guardou para esta tentativa. */
export function escolhasSalvas(tentativa: TentativaProva): Escolhas {
  return Object.fromEntries(tentativa.respostas.map(r => [r.provaQuestaoId, r.respostaEscolhida]));
}
