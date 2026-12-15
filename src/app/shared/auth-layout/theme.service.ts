import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly preferredTheme = window.matchMedia('(prefers-color-scheme: dark)');
  readonly darkMode = signal((localStorage.getItem('dateca-theme') ??
    (this.preferredTheme.matches ? 'dark' : 'light')) === 'dark');

  toggleTheme() {
    this.darkMode.update(dark => !dark);
    localStorage.setItem('dateca-theme', this.darkMode() ? 'dark' : 'light');
  }
}
