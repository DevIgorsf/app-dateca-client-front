/** Uma categoria de aviso e a escolha da pessoa. As obrigatórias (`opcional: false`) ficam sempre ligadas. */
export interface PreferenciaDeAviso {
  categoria: string;
  rotulo: string;
  ligada: boolean;
  opcional: boolean;
  /** Também chega no celular, para quem ativou as notificações do aparelho. */
  celular: boolean;
}

/** Inscrição do navegador como `PushSubscription.toJSON()` a entrega. */
export interface InscricaoDoNavegador {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/**
 * Notificações no celular:
 * - `indisponivel`: navegador sem suporte ou servidor sem push configurado;
 * - `bloqueado`: a pessoa negou a permissão e só pode liberar nas configurações do navegador;
 * - `desligado` e `ligado`: o aparelho está ou não inscrito.
 */
export type SituacaoDoCelular = 'indisponivel' | 'bloqueado' | 'desligado' | 'ligado';

/** A chave VAPID chega em base64url; o navegador a quer em bytes. */
export function chaveEmBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (base64url.length % 4)) % 4);
  const texto = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(texto.length));
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
  return bytes;
}

/** Só as categorias que vão ao celular, para explicar à pessoa o que ela vai receber lá. */
export function rotulosDoCelular(preferencias: PreferenciaDeAviso[]): string[] {
  return preferencias.filter(p => p.celular).map(p => p.rotulo);
}

export interface GrupoDePreferencias {
  titulo: string;
  itens: PreferenciaDeAviso[];
}

const ASSUNTOS = [
  { titulo: 'Provas', prefixos: ['PROVA_', 'REVISAO_'] },
  { titulo: 'Amigos e duelos', prefixos: ['AMIGO_', 'DUELO_'] },
  { titulo: 'Plano em grupo', prefixos: ['GRUPO_'] },
];

/** Reúne as categorias por assunto. Uma categoria nova do servidor cai em "Outros" até ganhar assunto aqui. */
export function porAssunto(preferencias: PreferenciaDeAviso[]): GrupoDePreferencias[] {
  const assunto = (p: PreferenciaDeAviso) =>
    ASSUNTOS.find(a => a.prefixos.some(x => p.categoria.startsWith(x)))?.titulo ?? 'Outros';
  return [...ASSUNTOS.map(a => a.titulo), 'Outros']
    .map(titulo => ({ titulo, itens: preferencias.filter(p => assunto(p) === titulo) }))
    .filter(g => g.itens.length > 0);
}
