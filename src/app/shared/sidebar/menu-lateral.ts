import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

const RECOLHIDO = 'sidebar_collapsed';

/** Estado do menu lateral. No celular ele fica fora da tela, e o botão da barra de cima o abre por cima da página. */
@Injectable({ providedIn: 'root' })
export class MenuLateral {
  private readonly telaDeCelular = window.matchMedia('(max-width: 767px)');
  readonly celular = signal(this.telaDeCelular.matches);
  readonly recolhido = signal(this.celular() || this.preferencia());
  readonly escondido = computed(() => this.celular() && this.recolhido());

  constructor() {
    // Girar o tablet ou redimensionar a janela troca entre gaveta e menu fixo.
    const trocar = (e: MediaQueryListEvent) => {
      this.celular.set(e.matches);
      this.recolhido.set(e.matches || this.preferencia());
    };
    this.telaDeCelular.addEventListener('change', trocar);
    inject(DestroyRef).onDestroy(() => this.telaDeCelular.removeEventListener('change', trocar));
  }

  alternar(): void {
    this.recolhido.update(r => !r);
    if (!this.celular()) localStorage.setItem(RECOLHIDO, String(this.recolhido()));
  }

  /** Fecha a gaveta do celular. Na tela larga o menu fica como está. */
  fechar(): void {
    if (this.celular()) this.recolhido.set(true);
  }

  /** Sem escolha guardada, começa recolhido no tablet para sobrar largura de leitura. */
  private preferencia(): boolean {
    const guardada = localStorage.getItem(RECOLHIDO);
    return guardada === null ? window.matchMedia('(max-width: 1023px)').matches : guardada === 'true';
  }
}
