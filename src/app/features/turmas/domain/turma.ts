export interface Turma {
  id: string;
  nome: string;
  periodo: string;
  disciplina: string;
  ativa: boolean;
  /** Nome da instituição dona da turma. Nulo ou ausente na turma do próprio professor. */
  nomeDaInstituicao?: string | null;
}

export const SITUACOES = {
  CONVOCADO: 'Convocado', INICIADO: 'Em andamento', ENTREGUE: 'Entregue',
  AUTOMATICO: 'Entrega automática', DISPENSADO: 'Dispensado', AUSENTE: 'Ausente',
};

export interface ProvaRecebida {
  provaId: string;
  turma: string;
  titulo: string;
  situacao: keyof typeof SITUACOES;
  status: string;
  abertura: string | null;
  encerramento: string | null;
  minutos: number | null;
  gabaritoAoFinal: boolean;
}

export interface PainelTurmas {
  turmas: Turma[];
  provas: ProvaRecebida[];
}

/** O que o aluno pode fazer com a prova recebida. Vazio quando não há o que abrir. */
export function acaoDaProva(prova: ProvaRecebida): '' | 'Ver resultado' | 'Continuar' | 'Responder' {
  if (prova.situacao === 'ENTREGUE' || prova.situacao === 'AUTOMATICO') return 'Ver resultado';
  if (prova.status !== 'Ativo') return '';
  if (prova.situacao === 'INICIADO') return 'Continuar';
  return prova.situacao === 'CONVOCADO' ? 'Responder' : '';
}

export function conviteValido(codigo: string) {
  return /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(codigo);
}
