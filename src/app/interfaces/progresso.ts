/** Dias de Brasília (yyyy-MM-dd). */
export interface SequenciaEstudo {
  /** Dias seguidos até hoje (ou até ontem, se ainda não estudou hoje: vale até a meia-noite). */
  atual: number;
  melhor: number;
  estudouHoje: boolean;
  ultimoDia: string | null;
  /** Folgas guardadas: cada 7 dias estudados na sequência dão uma, até 2. Um dia sem estudo gasta uma sozinho. */
  folgas?: number;
  /** Último dia sem estudo que uma folga cobriu, nesta sequência. */
  folgaUsadaEm?: string | null;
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

/** Linha do ranking do mês e da liga. Pontos: 10 por acerto e 3 por erro na primeira resposta, 4 ou 1 por revisão e 5 por dia de estudo. */
export interface LinhaDePontos {
  posicao: number;
  studentId: string;
  nome: string;
  pontos: number;
  primeiras: number;
  acertosDePrimeira: number;
  revisoes: number;
  dias: number;
  voce: boolean;
}

export interface RankingDePontos {
  inicio: string;
  fim: string;
  linhas: LinhaDePontos[];
  /** A linha do aluno, mesmo fora das linhas mostradas. */
  voce: LinhaDePontos | null;
}

export interface TurmaDaLiga {
  id: string;
  nome: string;
}

/** GET /progresso/liga/meta: meta semanal coletiva da turma, definida pelo professor ou 30 por aluno. */
export interface MetaDaTurma {
  questoes: number;
  /** false enquanto vale o padrão. */
  definida: boolean;
  /** Questões respondidas pela turma nesta semana, sem revisões. */
  feitas: number;
  alunos: number;
  semanaInicio: string;
  semanaFim: string;
}

/** Sem turma, `turma` e `ranking` vêm nulos. */
export interface LigaDaTurma {
  turmas: TurmaDaLiga[];
  turma: TurmaDaLiga | null;
  ranking: RankingDePontos | null;
}
