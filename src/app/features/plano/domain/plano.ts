export type Modo = 'LIVRE' | 'LIMITADO' | 'BLOQUEADO';
export type Janela = 'DIA' | 'MES' | 'TOTAL';

export interface RecursoDoPlano {
  recurso: string;
  rotulo: string;
  janela: Janela;
  modo: Modo;
  limite: number | null;
  consumo: number;
  renovaEm: string | null;
  excedido: boolean;
  origem: { nome: string; tipo: 'GRATUITO' | 'LEGADO' | 'MANUAL' | 'INSTITUICAO' | 'GRUPO'; fim: string | null };
}

export interface LiberacaoDoPlano {
  id: number;
  nomePlano: string;
  tipo: 'LEGADO' | 'MANUAL';
  situacao: 'VIGENTE' | 'AGENDADA' | 'ENCERRADA' | 'REVOGADA';
  inicio: string;
  fim: string | null;
}

/** Resposta de GET /acessos/me. O contrato é conferido em ContratosDosAplicativosTest, na API. */
export interface MeuPlano {
  publico: 'ALUNO' | 'PROFESSOR';
  observacao: boolean;
  recursos: RecursoDoPlano[];
  segmentos: { id: number; nome: string }[];
  concessoes: LiberacaoDoPlano[];
  /** Vaga numa instituição. Sem contrato vigente, não dá acesso. O fim é exclusivo. */
  instituicao?: { id: number; nome: string; vigente: boolean; fim: string | null } | null;
}

const PERIODO: Record<Janela, string> = { DIA: 'por dia', MES: 'por mês', TOTAL: 'no total' };

export function limite(r: RecursoDoPlano): string {
  if (r.modo === 'LIVRE') return 'Sem limite';
  if (r.modo === 'BLOQUEADO') return 'Não incluído';
  return `Até ${r.limite} ${PERIODO[r.janela]}`;
}

/** Fração usada do limite, de 0 a 100. Nula quando não há limite. */
export function uso(r: RecursoDoPlano): number | null {
  if (r.modo === 'LIVRE') return null;
  if (r.modo === 'BLOQUEADO' || !r.limite) return 100;
  return Math.min(100, Math.round(100 * r.consumo / r.limite));
}

/** Último dia de acesso, porque o fim gravado é exclusivo. */
export function ultimoDia(fim: string | null): string {
  if (!fim) return 'sem prazo';
  return new Date(new Date(fim).getTime() - 1).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

/** Planos que valem agora, com o gratuito sempre presente, os do grupo de que o aluno é membro e a vaga por último. */
export function vigentes(plano: MeuPlano): string[] {
  const liberados = plano.concessoes.filter(c => c.situacao === 'VIGENTE').map(c =>
    c.tipo === 'LEGADO' ? `${c.nomePlano}, por ter conta anterior aos planos` : `${c.nomePlano}, até ${ultimoDia(c.fim)}`);
  const doGrupo = new Map<string, string | null>();
  plano.recursos.filter(r => r.origem.tipo === 'GRUPO').forEach(r => doGrupo.set(r.origem.nome, r.origem.fim));
  const grupo = [...doGrupo].map(([nome, fim]) => `${nome}, pelo seu grupo, até ${ultimoDia(fim)}`);
  const vaga = plano.instituicao?.vigente ? [`Vaga em ${plano.instituicao.nome}, sem limite até ${ultimoDia(plano.instituicao.fim)}`] : [];
  return ['Gratuito', ...liberados, ...grupo, ...vaga];
}

export interface FaixaPesquisa {
  id: number;
  ordem: number;
  rotulo: string;
}

/** Pesquisa de disposição a pagar, feita uma vez a quem está no piloto há pelo menos 7 dias. */
export interface PesquisaPiloto {
  pendente: boolean;
  faixas: FaixaPesquisa[];
}

export const COMENTARIO_MAXIMO = 500;
