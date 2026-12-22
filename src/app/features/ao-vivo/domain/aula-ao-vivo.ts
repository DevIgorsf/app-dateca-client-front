export type Fase = 'PERGUNTA' | 'RESULTADO' | 'ENCERRADA';

export interface Alternativa {
  letra: string;
  texto: string | null;
  imagens: string[];
}

export interface Questao {
  id: string;
  numero: number;
  enunciado: string;
  imagens: string[];
  alternativas: Alternativa[];
}

export interface Colocacao {
  posicao: number;
  nome: string;
  pontos: number;
  acertos: number;
  voce: boolean;
}

/**
 * A aula ao vivo de uma turma do aluno. O gabarito, o acerto e o placar só vêm depois que o professor mostra o
 * resultado. Encerrada, a aula ainda aparece por alguns minutos, com o placar final.
 */
export interface AulaDoAluno {
  id: string;
  titulo: string;
  turma: string;
  numero: number;
  total: number;
  fase: Fase;
  questao: Questao | null;
  minhaResposta: string | null;
  gabarito: string | null;
  acertou: boolean | null;
  meusPontos: number;
  minhaPosicao: number | null;
  placar: Colocacao[];
}

export const ATUALIZACAO_MS = 2000;
