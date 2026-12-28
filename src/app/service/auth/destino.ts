const DESTINO = 'destinoAposLogin';
const EXPIROU = 'sessaoExpirada';

/** Página da área do aluno a reabrir depois do login. Outros endereços são ignorados. */
export function lembrarDestino(url: string): void {
  if (url.startsWith('/client/')) sessionStorage.setItem(DESTINO, url);
}

export function anotarSessaoExpirada(): void {
  sessionStorage.setItem(EXPIROU, '1');
  lembrarDestino(location.pathname + location.search);
}

export function sessaoExpirou(): boolean {
  return sessionStorage.getItem(EXPIROU) !== null;
}

export function destinoLembrado(): string | null {
  return sessionStorage.getItem(DESTINO);
}

export function esquecerDestino(): void {
  sessionStorage.removeItem(DESTINO);
  sessionStorage.removeItem(EXPIROU);
}
