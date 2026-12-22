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
  /** Último dia do contrato vigente, como 2027-06-30. Nulo para o gestor e sem contrato vigente. */
  acessoAte: string | null;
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

/** O que a vaga libera agora. Nulo para o gestor, que não ocupa vaga. */
export function textoDoAcesso(p: Participacao): string | null {
  if (p.papel === 'GESTOR') return null;
  return p.acessoAte ? `Sua vaga libera o banco de questões do contrato, sem limite, até ${p.acessoAte.split('-').reverse().join('/')}.`
    : 'A instituição está sem contrato vigente: por enquanto, a vaga não libera o banco de questões.';
}
