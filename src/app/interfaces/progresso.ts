/** Dias de Brasília (yyyy-MM-dd). */
export interface SequenciaEstudo {
  /** Dias seguidos até hoje (ou até ontem, se ainda não estudou hoje: vale até a meia-noite). */
  atual: number;
  melhor: number;
  estudouHoje: boolean;
  ultimoDia: string | null;
}

export interface MetaSemanal {
  questoes: number;
  /** false enquanto vale o padrão. */
  definida: boolean;
  feitas: number;
  semanaInicio: string;
  semanaFim: string;
}

export interface Conquista {
  codigo: string;
  titulo: string;
  descricao: string;
  /** Nome do ícone do Material Icons. */
  icone: string;
  /** null enquanto bloqueada. */
  desbloqueadaEm: string | null;
}

export interface Progresso {
  sequencia: SequenciaEstudo;
  meta: MetaSemanal;
  conquistasDesbloqueadas: number;
  conquistasTotal: number;
  /** Desbloqueadas nesta consulta. */
  novasConquistas: Conquista[];
}

export interface RankingSemanal {
  semanaInicio: string;
  semanaFim: string;
  linhas: Array<{
    posicao: number;
    studentId: string;
    nome: string;
    acertos: number;
    respondidas: number;
    voce: boolean;
  }>;
}
