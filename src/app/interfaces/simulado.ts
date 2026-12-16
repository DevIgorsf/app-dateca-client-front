import { ProvaAlternative, ProvaQuestaoAluno } from './prova';

export interface OpcaoSimulado {
  nome: string;
  questoes: number;
}

/** GET /simulado/opcoes: contagens já sem questões repetidas entre provas. */
export interface OpcoesSimulado {
  questoesDisponiveis: number;
  disciplinas: OpcaoSimulado[];
  topicos: OpcaoSimulado[];
}

export interface SimuladoForm {
  disciplina: string | null;
  topico: string | null;
  quantidade: number;
  /** null = sem limite de tempo */
  duracaoMinutos: number | null;
}

export interface SimuladoQuestao {
  questao: ProvaQuestaoAluno;
  /** Título da prova de onde a questão veio. */
  origem: string;
  topico: string;
  respostaEscolhida: ProvaAlternative | null;
  /** Gabarito e comentário só depois de finalizado. */
  correctAnswer: ProvaAlternative | null;
  correta: boolean | null;
  comment: string | null;
}

export interface Simulado {
  id: string;
  disciplina: string | null;
  topico: string | null;
  duracaoMinutos: number | null;
  iniciadoEm: string;
  prazo: string | null;
  agora: string;
  toleranciaSegundos: number;
  rascunhoSalvoEm: string | null;
  finalizado: boolean;
  finalizadoEm: string | null;
  envioAutomatico: boolean;
  acertos: number | null;
  totalQuestoes: number;
  questoes: SimuladoQuestao[];
}

export interface SimuladoResumo {
  id: string;
  disciplina: string | null;
  topico: string | null;
  duracaoMinutos: number | null;
  questoes: number;
  iniciadoEm: string;
  finalizado: boolean;
  finalizadoEm: string | null;
  acertos: number | null;
  totalQuestoes: number | null;
}
