/** Itens do menu lateral. Só rotas que já existem, com a mesma regra de acesso de antes. */
export interface ItemDoMenu {
  rotulo: string;
  icone: string;
  rota: string;
  /** Ativo só na rota exata; as telas derivadas entram em `tambem`. */
  exata?: boolean;
  /** Começos de rota que pertencem a este item sem estar abaixo dele. */
  tambem?: string[];
  para?: 'aluno' | 'admin';
}

export interface GrupoDoMenu {
  titulo: string | null;
  itens: ItemDoMenu[];
}

export const GRUPOS_DO_MENU: GrupoDoMenu[] = [
  { titulo: null, itens: [{ rotulo: 'Início', icone: 'home', rota: '/client/dashboard' }] },
  {
    titulo: 'Estudar',
    itens: [
      { rotulo: 'Quiz', icone: 'quiz', rota: '/client/quizz' },
      { rotulo: 'Simulados', icone: 'timer', rota: '/client/simulados', para: 'aluno' },
      { rotulo: 'Caderno de erros', icone: 'menu_book', rota: '/client/caderno', para: 'aluno' },
      { rotulo: 'Provas disponíveis', icone: 'assignment', rota: '/client/provas/disponiveis', tambem: ['/client/provas/responder'] },
    ],
  },
  {
    titulo: 'Acompanhar',
    itens: [
      { rotulo: 'Minha evolução', icone: 'insights', rota: '/client/evolucao', para: 'aluno' },
      { rotulo: 'Meu progresso', icone: 'flag', rota: '/client/progresso', para: 'aluno' },
      { rotulo: 'Correções', icone: 'fact_check', rota: '/client/revisoes', para: 'aluno' },
      { rotulo: 'Ranking', icone: 'leaderboard', rota: '/client/pontuacao' },
    ],
  },
  {
    titulo: 'Provas e grupos',
    itens: [
      {
        rotulo: 'Minhas provas', icone: 'edit_note', rota: '/client/provas', exata: true,
        tambem: ['/client/provas/criar', '/client/provas/editar', '/client/provas/visualizar'],
      },
      { rotulo: 'Minhas turmas', icone: 'groups', rota: '/client/turmas', para: 'aluno' },
      { rotulo: 'Amigos', icone: 'person_add', rota: '/client/adicionar', tambem: ['/client/duelo'] },
    ],
  },
  {
    titulo: 'Administração',
    itens: [{ rotulo: 'Importar prova', icone: 'upload_file', rota: '/client/importacao', para: 'admin' }],
  },
];

export const ITENS_DA_CONTA: ItemDoMenu[] = [
  { rotulo: 'Meu plano', icone: 'card_membership', rota: '/client/plano', para: 'aluno' },
  { rotulo: 'Perfil', icone: 'person', rota: '/client/perfil' },
  { rotulo: 'Ajuda e reportar problema', icone: 'help', rota: '/client/ajuda', para: 'aluno' },
];

/** A administração vê também o menu do aluno, com o perfil de aluno da própria conta. */
export function podeVer(item: ItemDoMenu, role?: string | null): boolean {
  if (item.para === 'admin') return role === 'ADMIN';
  if (item.para === 'aluno') return role === 'STUDENT' || role === 'ADMIN';
  return true;
}

const dentroDe = (url: string, rota: string) => url === rota || url.startsWith(rota + '/');

/** Tela derivada, como responder uma prova, que não fica abaixo da rota do item. */
export function derivada(item: ItemDoMenu, url: string): boolean {
  return !!item.tambem?.some(rota => dentroDe(url, rota));
}

export function contem(item: ItemDoMenu, url: string): boolean {
  return derivada(item, url) || (item.exata ? url === item.rota : dentroDe(url, item.rota));
}

/** Item e grupo da tela atual, para o caminho do cabeçalho. */
export function localizar(url: string): { grupo: string | null; item: ItemDoMenu } | null {
  for (const grupo of GRUPOS_DO_MENU) {
    const item = grupo.itens.find(i => contem(i, url));
    if (item) return { grupo: grupo.titulo, item };
  }
  const daConta = ITENS_DA_CONTA.find(i => contem(i, url));
  return daConta ? { grupo: 'Conta', item: daConta } : null;
}
