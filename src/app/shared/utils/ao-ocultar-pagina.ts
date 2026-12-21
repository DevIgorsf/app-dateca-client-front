import { DestroyRef } from '@angular/core';

/**
 * Avisa quando a página vai para segundo plano ou é fechada, enquanto a tela existir.
 * No celular, `visibilitychange` costuma ser o último evento antes de o sistema encerrar a aba.
 */
export function aoOcultarPagina(destroyRef: DestroyRef, acao: () => void): void {
  const ocultar = () => {
    if (document.visibilityState === 'hidden') acao();
  };
  document.addEventListener('visibilitychange', ocultar);
  window.addEventListener('pagehide', acao);
  destroyRef.onDestroy(() => {
    document.removeEventListener('visibilitychange', ocultar);
    window.removeEventListener('pagehide', acao);
  });
}
