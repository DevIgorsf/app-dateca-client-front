import { PointsEnum } from './pointsEnum';
import type { OpcoesSimulado } from './simulado';

export type ProvaStatus = 'Rascunho' | 'Agendado' | 'Ativo' | 'Encerrado' | 'Retirada';
export type ProvaVisibilidade = 'TODOS' | 'AMIGOS' | 'GRUPO' | 'TURMA';
export type ProvaAlternative = 'A' | 'B' | 'C' | 'D' | 'E';

export interface ProvaQuestaoForm {
  statement: string;
  alternativeA: string;
  alternativeB: string;
  alternativeC: string;
  alternativeD: string;
  alternativeE: string;
  correctAnswer: ProvaAlternative | '' | null;
  comment: string | null;
  /** Questão do banco oficial. O servidor copia o conteúdo e o gabarito; os outros campos são ignorados. */
  bancoId?: string | null;
}

/** Na questão do banco, o gabarito e o comentário vêm nulos: nem o autor os vê. */
export interface ProvaQuestaoDTO extends ProvaQuestaoForm {
  id: string;
  ordem: number;
}

/** Questão do banco oficial para montar a prova, sem o gabarito. GET /prova/banco */
export interface QuestaoDoBanco {
  id: string;
  enunciado: string;
  alternativas: (string | null)[];
  banca: string | null;
  ano: number | null;
  disciplina: string;
  especialidade: string | null;
  assunto: string | null;
}

export interface BancoParaProva {
  total: number;
  pagina: number;
  tamanho: number;
  itens: QuestaoDoBanco[];
  opcoes: OpcoesSimulado;
}

export type MotivoDenuncia = 'OFENSIVO' | 'ERRADA' | 'COPIA' | 'PROPAGANDA' | 'OUTRO';

/** Body de POST /prova e PUT /prova/:id */
export interface ProvaForm {
  titulo: string;
  descricao: string | null;
  disciplina: string;
  dificuldade: PointsEnum;
  capaUrl: string | null;
  questoes: ProvaQuestaoForm[];
  dataAbertura: string | null;
  horaAbertura: string | null;
  dataEncerramento: string | null;
  maxParticipantes: number | null;
  visibilidade: ProvaVisibilidade;
  /** 'Rascunho' salva sem publicar; null (ou qualquer outro valor) publica imediatamente */
  status: 'Rascunho' | null;
  /** Tempo para responder, a partir do início de cada aluno. null = sem limite. */
  duracaoMinutos: number | null;
  /** Modo prova: nota, gabarito e ranking só depois do encerramento (exige dataEncerramento). */
  gabaritoAoFinal: boolean;
}

/** Itens de GET /prova/minhas e GET /prova/publicas */
export interface ProvaResumoDTO {
  historica?: boolean;
  id: string;
  titulo: string;
  disciplina: string;
  dificuldade: PointsEnum;
  capaUrl: string | null;
  status: ProvaStatus;
  participantes: number;
  rankingDisponivel: boolean;
  dataAbertura: string | null;
  horaAbertura: string | null;
  dataEncerramento: string | null;
  maxParticipantes: number | null;
  visibilidade: ProvaVisibilidade;
  criadaEm: string;
  duracaoMinutos: number | null;
  gabaritoAoFinal: boolean;
  /** Prova de aluno aberta a todos: só questões do banco, mesmo tempo e uma tentativa. */
  desafio?: boolean;
  /** Preenchido quando a administração retirou a prova. */
  retiradaMotivo?: string | null;
  /** Desafio rápido: questões sorteadas do banco, que o autor também responde. */
  sorteada?: boolean;
}

/** Retorno de POST /prova/desafio-rapido. O tempo do autor já começou. */
export interface DesafioRapidoCriado {
  id: string;
  questoes: number;
  minutos: number;
  encerramento: string;
}

/** Retorno de GET /prova/:id, POST /prova e PUT /prova/:id */
export interface ProvaDetalheDTO extends ProvaResumoDTO {
  descricao: string | null;
  criadorId: string;
  questoes: ProvaQuestaoDTO[];
}

/** Itens de GET /prova/:id/ranking (ordenado pelo total de acertos) */
export interface ProvaRankingDTO {
  posicao: number;
  studentId: string;
  nomeAluno: string;
  pontuacao: number;
  acertos: number;
  respondidoEm: string;
}

export function novaQuestaoVazia(): ProvaQuestaoForm {
  return {
    statement: '',
    alternativeA: '',
    alternativeB: '',
    alternativeC: '',
    alternativeD: '',
    alternativeE: '',
    correctAnswer: '',
    comment: '',
  };
}

export interface ProvaQuestaoAluno extends Record<`alternative${ProvaAlternative}`, string | null> {
  sharedText?: { groupId: string; text: string } | null;
  id: string;
  statement: string;
  imagens: string[];
  imagensAlternativas?: Partial<Record<ProvaAlternative, string[]>>;
}

export interface RespostaProva {
  provaQuestaoId: string;
  respostaEscolhida: ProvaAlternative;
}

/** Tentativa iniciada. Os instantes vêm em UTC (ISO); o cronômetro usa `prazo - agora`, ambos do servidor. */
export interface TentativaProva {
  iniciadoEm: string;
  /** null = sem limite de tempo */
  prazo: string | null;
  agora: string;
  toleranciaSegundos: number;
  respostas: RespostaProva[];
  rascunhoSalvoEm: string | null;
}

/**
 * GET /prova/:id/questoes/aluno e POST /prova/:id/iniciar.
 * Prova com duração ainda não iniciada: `tentativa` null e `questoes` vazia.
 */
export interface ProvaAluno {
  id: string;
  titulo: string;
  descricao: string | null;
  questoes: ProvaQuestaoAluno[];
  totalQuestoes: number;
  duracaoMinutos: number | null;
  gabaritoAoFinal: boolean;
  /** Quando o gabarito do modo prova é liberado (horário de Brasília, sem fuso). */
  gabaritoLiberadoEm: string | null;
  tentativa: TentativaProva | null;
  /** Criada por um aluno: pode ser denunciada. */
  deAluno?: boolean;
  desafio?: boolean;
}

/**
 * Retorno de POST /prova/:id/responder e GET /prova/:id/resultado.
 * No modo prova, antes do encerramento: `acertos` e `pontuacao` null e `gabarito` vazio.
 */
export interface ResultadoProva {
  acertos: number | null;
  totalQuestoes: number;
  pontuacao: number | null;
  gabarito: Array<{
    provaQuestaoId: string;
    /** null = questão anulada, com ponto concedido */
    correctAnswer: ProvaAlternative | null;
    respostaEscolhida: ProvaAlternative | null;
    correta: boolean;
    comment: string | null;
  }>;
  gabaritoDisponivel: boolean;
  gabaritoLiberadoEm: string | null;
  /** O tempo acabou e o servidor enviou as respostas salvas. */
  envioAutomatico: boolean;
}
