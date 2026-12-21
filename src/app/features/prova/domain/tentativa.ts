import type { ProvaAlternative, TentativaProva } from 'src/app/interfaces/prova';

/** Alternativa marcada em cada questão, pelo id da questão. */
export type Escolhas = Record<string, ProvaAlternative>;

/** Respostas que o servidor guardou para esta tentativa. */
export function escolhasSalvas(tentativa: TentativaProva): Escolhas {
  return Object.fromEntries(tentativa.respostas.map(r => [r.provaQuestaoId, r.respostaEscolhida]));
}

/** Falha de rede ou do servidor: vale repetir. Recusas (sem acesso, prazo encerrado) não mudam com a repetição. */
export function falhaPassageira(status: number): boolean {
  return status === 0 || status === 408 || status === 429 || status >= 500;
}

/** Espera antes de salvar o rascunho de novo: 5, 10, 20, 40 e no máximo 60 segundos. */
export function esperaParaRepetir(falhasSeguidas: number): number {
  return Math.min(60_000, 5_000 * 2 ** (falhasSeguidas - 1));
}
