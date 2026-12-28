export type TipoNotificacao =
  | 'PROVA_PUBLICADA'
  | 'PROVA_AGENDADA'
  | 'PROVA_PRAZO'
  | 'REVISAO_PUBLICADA'
  | 'PROVA_INICIADA'
  | 'AMIGO_SUPEROU_PROVA'
  | 'AMIGO_SUPEROU_SEMANA'
  | 'PROVA_RETIRADA'
  | 'DUELO_CONVITE'
  | 'GRUPO_MEMBROS'
  | 'GRUPO_REMOVIDO'
  | 'CHAMADO_ATUALIZADO';

export interface Notificacao {
  id: number;
  tipo: TipoNotificacao;
  titulo: string;
  mensagem: string;
  /** Rota do app, como /client/provas/responder/<id>. */
  link: string | null;
  criadaEm: string;
  lida: boolean;
}
