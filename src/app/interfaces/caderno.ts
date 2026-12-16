import { ProvaAlternative, ProvaQuestaoAluno } from './prova';

/** Caixas do sistema de Leitner: 1 (revisa amanhã) a 4 (revisa em 15 dias). */
export const INTERVALO_DIAS_POR_CAIXA = [1, 3, 7, 15];
export const ACERTOS_PARA_SAIR = 4;

export interface CadernoItem {
  id: string;
  /** Início do enunciado. */
  enunciado: string;
  /** Prova de onde a questão veio. */
  origem: string;
  caixa: number;
  acertosSeguidos: number;
  /** Dia (yyyy-MM-dd, Brasília). */
  proximaRevisao: string;
  erros: number;
}

export interface CadernoTopico {
  topico: string;
  total: number;
  paraHoje: number;
  /** Quantidade em cada caixa, da 1 à 4. */
  porCaixa: number[];
  itens: CadernoItem[];
}

export interface Caderno {
  ativos: number;
  paraHoje: number;
  /** Questões que saíram do caderno depois de 4 acertos seguidos. */
  dominadas: number;
  topicos: CadernoTopico[];
}

export interface Revisao {
  itemId: string;
  questao: ProvaQuestaoAluno;
  topico: string;
  origem: string;
  caixa: number;
  erros: number;
}

export interface RevisoesHoje {
  total: number;
  /** No máximo as 50 primeiras. */
  itens: Revisao[];
}

export interface ResultadoRevisao {
  correta: boolean;
  correctAnswer: ProvaAlternative;
  comment: string | null;
  caixa: number;
  acertosSeguidos: number;
  /** null quando a questão saiu do caderno. */
  proximaRevisao: string | null;
  concluida: boolean;
  restantesHoje: number;
}
