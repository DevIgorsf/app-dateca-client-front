import { Injectable, computed, signal } from '@angular/core';

const RECOLHIDO = 'sidebar_collapsed';

/** Estado do menu lateral. No celular ele fica fora da tela, e o botão da barra de cima o abre por cima da página. */
@Injectable({ providedIn: 'root' })
export class MenuLateral {
  readonly celular = signal(window.matchMedia('(max-width: 767px)').matches);
  readonly recolhido = signal(this.celular() || localStorage.getItem(RECOLHIDO) === 'true');
  readonly escondido = computed(() => this.celular() && this.recolhido());

  alternar(): void {
    this.recolhido.update(r => !r);
    if (!this.celular()) localStorage.setItem(RECOLHIDO, String(this.recolhido()));
  }

  /** Fecha a gaveta do celular. Na tela larga o menu fica como está. */
  fechar(): void {
    if (this.celular()) this.recolhido.set(true);
  }
}
