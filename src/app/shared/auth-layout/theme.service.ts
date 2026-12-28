import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

/** Tema claro ou escuro de todo o aplicativo, guardado no aparelho. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly raiz = inject(DOCUMENT).documentElement;
  private readonly preferredTheme = window.matchMedia('(prefers-color-scheme: dark)');
  readonly darkMode = signal((localStorage.getItem('dateca-theme') ??
    (this.preferredTheme.matches ? 'dark' : 'light')) === 'dark');

  constructor() {
    this.raiz.classList.toggle('dark', this.darkMode());
    effect(() => { this.raiz.classList.toggle('dark', this.darkMode()); });
  }

  toggleTheme() {
    this.darkMode.update(dark => !dark);
    localStorage.setItem('dateca-theme', this.darkMode() ? 'dark' : 'light');
  }
}
