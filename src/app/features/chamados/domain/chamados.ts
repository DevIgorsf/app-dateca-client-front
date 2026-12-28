export type TipoChamado = 'PROBLEMA_PLATAFORMA' | 'ERRO_QUESTAO' | 'DUVIDA_PLATAFORMA';
export type StatusChamado = 'ABERTO' | 'EM_ANALISE' | 'AGUARDANDO_ALUNO' | 'RESOLVIDO';
export type MotivoErro = 'GABARITO' | 'ENUNCIADO' | 'IMAGEM' | 'DESATUALIZADA' | 'OUTRO';

export interface QuestaoDoChamado {
  id: string;
  prova: string;
  titulo: string;
  numero: number;
  trecho: string;
}

export interface ResumoDoChamado {
  id: number;
  tipo: TipoChamado;
  status: StatusChamado;
  trecho: string;
  criadoEm: string;
  atualizadoEm: string;
  naoLido: boolean;
  questao: QuestaoDoChamado | null;
}

export interface PaginaDeChamados {
  content: ResumoDoChamado[];
  totalElements: number;
}

export interface MensagemDoChamado {
  id: number;
  daAdministracao: boolean;
  /** Nulo quando `retida`: a resposta espera a liberação do gabarito. */
  texto: string | null;
  retida: boolean;
  criadaEm: string;
  anexos: { id: number; tipo: string; tamanho: number }[];
}

export interface Chamado {
  id: number;
  tipo: TipoChamado;
  status: StatusChamado;
  motivo: MotivoErro | null;
  questao: QuestaoDoChamado | null;
  criadoEm: string;
  podeResponder: boolean;
  podeReabrir: boolean;
  mensagens: MensagemDoChamado[];
}

export interface DadosTecnicos {
  rota: string | null;
  navegador: string;
  tela: string;
  versaoApp: string;
}

export interface NovoChamado {
  tipo: TipoChamado;
  texto: string;
  questao?: string;
  motivo?: MotivoErro;
  tecnicos?: DadosTecnicos;
}

export const TIPOS: { valor: TipoChamado; rotulo: string; detalhe: string; icone: string }[] = [
  { valor: 'ERRO_QUESTAO', rotulo: 'Erro em uma questão', detalhe: 'Gabarito, enunciado, imagem ou conteúdo desatualizado.', icone: 'flag' },
  { valor: 'PROBLEMA_PLATAFORMA', rotulo: 'Problema na plataforma', detalhe: 'Algo travou, não abriu ou não funcionou.', icone: 'bug_report' },
  { valor: 'DUVIDA_PLATAFORMA', rotulo: 'Dúvida sobre o uso', detalhe: 'Como usar uma tela ou encontrar algo.', icone: 'help' },
];

export const MOTIVOS: { valor: MotivoErro; rotulo: string }[] = [
  { valor: 'GABARITO', rotulo: 'Gabarito errado' },
  { valor: 'ENUNCIADO', rotulo: 'Enunciado ou alternativas' },
  { valor: 'IMAGEM', rotulo: 'Imagem' },
  { valor: 'DESATUALIZADA', rotulo: 'Conteúdo desatualizado' },
  { valor: 'OUTRO', rotulo: 'Outro' },
];

export const STATUS: Record<StatusChamado, string> = {
  ABERTO: 'Aberto',
  EM_ANALISE: 'Em análise',
  AGUARDANDO_ALUNO: 'Aguardando você',
  RESOLVIDO: 'Resolvido',
};

export const rotuloDoTipo = (tipo: TipoChamado) => TIPOS.find(t => t.valor === tipo)?.rotulo ?? '';
export const rotuloDoMotivo = (motivo: MotivoErro | null) => MOTIVOS.find(m => m.valor === motivo)?.rotulo ?? '';

/** Limites do servidor. O relato de questão usa o tamanho da Central de correções. */
export const TEXTO_MAXIMO = 4000;
export const TEXTO_DO_ERRO = 1200;
export const IMAGENS = 3;
const TAMANHO = 5 * 1024 * 1024;
const FORMATOS = ['image/png', 'image/jpeg', 'image/webp'];

/** Motivo da recusa, ou vazio. O servidor confere de novo pelo conteúdo do arquivo. */
export function recusaDasImagens(arquivos: { type: string; size: number }[]): string {
  if (arquivos.length > IMAGENS) return `Envie até ${IMAGENS} imagens por mensagem.`;
  if (arquivos.some(a => !FORMATOS.includes(a.type))) return 'Envie imagens PNG, JPG ou WebP.';
  if (arquivos.some(a => a.size > TAMANHO)) return 'Cada imagem pode ter até 5 MB.';
  return '';
}

/** Tela de onde o aluno veio, sem parâmetros nem fragmento. As telas da própria ajuda não contam. */
export function rotaDoProblema(url: string | null | undefined): string | null {
  const rota = url?.split(/[?#;]/)[0];
  return !rota || rota === '/' || rota.startsWith('/client/ajuda') ? null : rota;
}
