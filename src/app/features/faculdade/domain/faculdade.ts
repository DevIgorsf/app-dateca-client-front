/** Faculdade do catálogo. `aprovada` é false enquanto a sugestão do aluno espera a administração. */
export interface Faculdade {
  id: number;
  nome: string;
  sigla: string | null;
  cidade: string | null;
  uf: string | null;
  aprovada: boolean;
}

/** GET /aluno/faculdade: sem faculdade informada, `faculdade` vem nula. */
export interface EscolhaDeFaculdade {
  faculdade: Faculdade | null;
}

export interface SugestaoDeFaculdade {
  nome: string;
  sigla?: string | null;
  cidade?: string | null;
  uf?: string | null;
}

export type PeriodoDoPlacar = 'SEMANA' | 'MES';

export interface LinhaDoPlacarDeFaculdades {
  posicao: number;
  faculdade: number;
  nome: string;
  sigla: string | null;
  uf: string | null;
  /** Alunos que escolheram a faculdade. */
  alunos: number;
  /** Alunos que pontuaram no período. */
  ativos: number;
  pontos: number;
  pontosPorAluno: number;
  sua: boolean;
}

/** A faculdade do aluno. `linha` vem nula fora do placar: sugestão em análise ou menos alunos que o mínimo. */
export interface SuaFaculdadeNoPlacar {
  faculdade: number;
  nome: string;
  aprovada: boolean;
  linha: LinhaDoPlacarDeFaculdades | null;
  /** Colegas que faltam para a faculdade entrar no placar. */
  faltam: number;
}

/** GET /progresso/faculdades. `sua` vem nula para quem não informou a faculdade. */
export interface PlacarDasFaculdades {
  periodo: PeriodoDoPlacar;
  inicio: string;
  fim: string;
  minimo: number;
  linhas: LinhaDoPlacarDeFaculdades[];
  sua: SuaFaculdadeNoPlacar | null;
}

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR',
  'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

/** "UFPE · Recife/PE", sem as partes vazias. */
export function detalheDaFaculdade(f: Pick<Faculdade, 'sigla' | 'cidade' | 'uf'>): string {
  const lugar = [f.cidade, f.uf].filter(Boolean).join('/');
  return [f.sigla, lugar].filter(Boolean).join(' · ');
}
