import { Notificacao } from 'src/app/interfaces/notificacao';

export const ICONES: Record<Notificacao['tipo'], string> = {
  PROVA_PUBLICADA: 'assignment',
  PROVA_PRAZO: 'schedule',
  REVISAO_PUBLICADA: 'fact_check',
  PROVA_AGENDADA: 'event',
  PROVA_INICIADA: 'play_circle',
  AMIGO_SUPEROU_PROVA: 'emoji_events',
  AMIGO_SUPEROU_SEMANA: 'leaderboard',
  PROVA_RETIRADA: 'report',
  DUELO_CONVITE: 'sports_kabaddi',
  GRUPO_MEMBROS: 'group',
  GRUPO_REMOVIDO: 'group_remove',
  CHAMADO_ATUALIZADO: 'support_agent',
};

/** "agora", "há 5 min", "há 3 h", "há 2 dias". */
export function haQuantoTempo(data: string, agora = new Date()): string {
  const minutos = Math.max(0, Math.floor((agora.getTime() - new Date(data).getTime()) / 60_000));
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

export interface GrupoDeNotificacoes {
  titulo: string;
  itens: Notificacao[];
}

/** Separa por dia do calendário local, sem grupos vazios e na ordem recebida. */
export function agruparPorDia(lista: Notificacao[], agora = new Date()): GrupoDeNotificacoes[] {
  const inicioDoDia = (diasAtras: number) =>
    new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - diasAtras).getTime();
  const faixas = [
    { titulo: 'Hoje', desde: inicioDoDia(0) },
    { titulo: 'Ontem', desde: inicioDoDia(1) },
    { titulo: 'Últimos 7 dias', desde: inicioDoDia(6) },
    { titulo: 'Mais antigas', desde: -Infinity },
  ];
  const faixaDe = (n: Notificacao) => faixas.find(f => new Date(n.criadaEm).getTime() >= f.desde);
  return faixas
    .map(f => ({ titulo: f.titulo, itens: lista.filter(n => faixaDe(n) === f) }))
    .filter(g => g.itens.length > 0);
}
