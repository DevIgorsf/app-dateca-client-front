import { QuestionMultipleChoice } from 'src/app/interfaces/questionMultipleChoice';

export type FaseDoDuelo = 'CONVITE' | 'CONTAGEM' | 'PERGUNTA' | 'RESULTADO' | 'ENCERRADO' | 'RECUSADO' | 'CANCELADO' | 'EXPIRADO';

export interface JogadorDoDuelo {
  id: string;
  nome: string;
  pontos: number;
  acertos: number;
}

/**
 * GET /duelos/atual. Na pergunta, os pontos não contam a questão atual. `restanteMs` é o tempo até a fase mudar,
 * nulo quando o duelo acabou.
 */
export interface Duelo {
  id: string;
  fase: FaseDoDuelo;
  souDesafiante: boolean;
  voce: JogadorDoDuelo;
  oponente: JogadorDoDuelo;
  total: number;
  numero: number;
  restanteMs: number | null;
  questao: QuestionMultipleChoice | null;
  minhaResposta: string | null;
  oponenteRespondeu: boolean;
  gabarito: string | null;
  acertei: boolean | null;
  oponenteAcertou: boolean | null;
  resultado: 'VITORIA' | 'DERROTA' | 'EMPATE' | null;
  confronto: { vitorias: number; derrotas: number; empates: number };
}

export const TAMANHOS = [5, 10] as const;

/** Durante o duelo, a tela consulta a API a cada segundo. */
export const ATUALIZACAO_MS = 1000;

export const TERMINADAS: FaseDoDuelo[] = ['ENCERRADO', 'RECUSADO', 'CANCELADO', 'EXPIRADO'];

export function terminado(duelo: Duelo | null): boolean {
  return !duelo || TERMINADAS.includes(duelo.fase);
}

/** 65000 → "1:05". */
export function minutosESegundos(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
