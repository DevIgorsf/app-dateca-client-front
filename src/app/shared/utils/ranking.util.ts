import { getAvatarColor, getInitials } from './avatar.util';
import { LinhaDePontos } from 'src/app/interfaces/progresso';

/** Linha de `/aluno/ranking` e `/aluno/ranking-geral`. `index` é a posição no ranking geral, a partir de 1. */
export interface RankingResponse {
  index?: number;
  student?: { name?: string; points?: number; voce?: boolean };
}

export interface RankingEntry {
  position: number;
  name: string;
  points: number;
  initials: string;
  color: string;
  isCurrentUser: boolean;
}

/** Sem `voce` na resposta, reconhece o aluno pelo nome. */
export function buildRankingEntries(raw: RankingResponse[], currentStudentName?: string): RankingEntry[] {
  return (raw || []).map((entry, index) => {
    const name = entry?.student?.name ?? 'Aluno';
    return {
      position: entry?.index ?? index + 1,
      name,
      points: entry?.student?.points ?? 0,
      initials: getInitials(name),
      color: getAvatarColor(index),
      isCurrentUser: entry?.student?.voce ?? (!!currentStudentName && name === currentStudentName),
    };
  });
}

export function entriesDePontos(linhas: LinhaDePontos[]): RankingEntry[] {
  return linhas.map((linha, index) => ({
    position: linha.posicao,
    name: linha.nome,
    points: linha.pontos,
    initials: getInitials(linha.nome),
    color: getAvatarColor(index),
    isCurrentUser: linha.voce,
  }));
}
