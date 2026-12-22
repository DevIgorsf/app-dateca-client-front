export type PapelNaInstituicao = 'GESTOR' | 'PROFESSOR' | 'ALUNO';
export type EstadoConvite = 'PENDENTE' | 'VENCIDO' | 'ACEITO' | 'RECUSADO' | 'CANCELADO';

export interface MeuConvite {
  id: number;
  instituicao: string;
  papel: PapelNaInstituicao;
  expiraEm: string;
}

export interface Participacao {
  instituicao: number;
  nome: string;
  papel: PapelNaInstituicao;
  desde: string;
}

export interface Minha {
  participacao: Participacao | null;
  convites: MeuConvite[];
}

export interface ConviteAberto {
  instituicao: string;
  papel: PapelNaInstituicao;
  email: string;
  estado: EstadoConvite;
  expiraEm: string;
}

/** E-mail do convite levado ao cadastro, para a conta nova receber o convite. Só na aba atual. */
export const EMAIL_DO_CONVITE = 'emailDoConvite';

export const PAPEIS: Record<PapelNaInstituicao, string> = { GESTOR: 'gestor', PROFESSOR: 'professor', ALUNO: 'aluno' };
export const ESTADOS: Record<EstadoConvite, string> = {
  PENDENTE: 'pendente', VENCIDO: 'vencido', ACEITO: 'aceito', RECUSADO: 'recusado', CANCELADO: 'cancelado',
};
