import { ProvaStatus, ProvaVisibilidade } from 'src/app/interfaces/prova';

export function provaStatusClass(status: ProvaStatus): string {
  switch (status) {
    case 'Rascunho': return 'badge--rascunho';
    case 'Agendado': return 'badge--agendado';
    case 'Ativo': return 'badge--ativo';
    case 'Encerrado': return 'badge--encerrado';
    case 'Retirada': return 'badge--retirada';
  }
}

export function provaVisibilidadeLabel(visibilidade: ProvaVisibilidade): string {
  switch (visibilidade) {
    case 'AMIGOS': case 'GRUPO': return 'Somente amigos';
    case 'TURMA': return 'Turma';
    default: return 'Desafio público';
  }
}
