import { ProvaAlternative, ProvaQuestaoAluno } from './prova';

export interface OpcaoSimulado {
  nome: string;
  questoes: number;
}

export type SituacaoSimulado = 'NAO_RESPONDIDAS' | 'ERRADAS';

/** Recorte do banco. null = sem filtro. */
export interface FiltroSimulado {
  disciplina: string | null;
  especialidade: string | null;
  assunto: string | null;
  banca: string | null;
  ano: string | null;
  situacao: SituacaoSimulado | null;
}

/** GET /simulado/opcoes: cada lista já considera os outros filtros. */
export interface OpcoesSimulado {
  questoesNoBanco: number;
  questoesDisponiveis: number;
  disciplinas: OpcaoSimulado[];
  especialidades: OpcaoSimulado[];
  assuntos: OpcaoSimulado[];
  bancas: OpcaoSimulado[];
  anos: OpcaoSimulado[];
  situacoes: OpcaoSimulado[];
}

export interface SimuladoForm extends FiltroSimulado {
  quantidade: number;
  /** null = sem limite de tempo */
  duracaoMinutos: number | null;
}

export interface SimuladoQuestao {
  questao: ProvaQuestaoAluno;
  /** Título da prova de onde a questão veio. */
  origem: string;
  /** Só depois da correção, para não dar uma dica da resposta. */
  topico: string | null;
  respostaEscolhida: ProvaAlternative | null;
  /** Gabarito e comentário só depois de finalizado. */
  correctAnswer: ProvaAlternative | null;
  correta: boolean | null;
  comment: string | null;
  /** A questão está em uma prova que o aluno ainda vai entregar. A correção aparece depois. */
  gabaritoRetido: boolean;
}

export interface Simulado {
  id: string;
  /** Recorte usado na montagem; vazio quando foi o banco inteiro. */
  filtros: string[];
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
  /** Recorte usado na montagem; vazio quando foi o banco inteiro. */
  filtros: string[];
  duracaoMinutos: number | null;
  questoes: number;
  iniciadoEm: string;
  finalizado: boolean;
  finalizadoEm: string | null;
  acertos: number | null;
  totalQuestoes: number | null;
}
