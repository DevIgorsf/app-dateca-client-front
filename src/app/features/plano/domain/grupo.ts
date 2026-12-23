/** Contratos de /acessos/me/grupo, conferidos em ContratosDosAplicativosTest, na API. */
export type Posicao = 'TITULAR' | 'MEMBRO';

export interface IntegranteDoGrupo {
  conta: number;
  nome: string;
  titular: boolean;
  entrouEm: string | null;
}

export interface MeuGrupo {
  posicao: Posicao;
  titular: string;
  /** Planos em grupo do titular que valem agora. */
  planos: string[];
  vigente: boolean;
  /** Exclusivo, como nas liberações. */
  fim: string | null;
  /** Só para o titular. */
  codigo: string | null;
  pessoas: number;
  maximo: number;
  integrantes: IntegranteDoGrupo[];
}

export interface ConviteDoGrupo {
  titular: string;
  planos: string[];
  vigente: boolean;
  pessoas: number;
  maximo: number;
}

/** O alfabeto do código não tem 0, O, 1, I nem L. */
const CODIGO = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$/;

/** O código como a API o grava, ou nulo se o texto não pode ser um código. */
export function normalizarCodigo(texto: string | null | undefined): string | null {
  const codigo = (texto ?? '').replace(/[\s-]/g, '').toUpperCase();
  return CODIGO.test(codigo) ? codigo : null;
}

/** ABCD-EFGH, mais fácil de ler e ditar. */
export function codigoLegivel(codigo: string): string {
  return codigo.slice(0, 4) + '-' + codigo.slice(4);
}

export function linkDoGrupo(origem: string, codigo: string): string {
  return `${origem}/client/plano?grupo=${encodeURIComponent(codigo)}`;
}

export function nomesDosPlanos(planos: string[]): string {
  return planos.length ? planos.join(', ') : 'em grupo';
}
