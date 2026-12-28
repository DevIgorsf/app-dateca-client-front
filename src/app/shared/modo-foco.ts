import { Injectable, signal } from '@angular/core';

/** Resolução de prova ou simulado: a casca do aplicativo esconde o menu e o cabeçalho. */
@Injectable({ providedIn: 'root' })
export class ModoFoco {
  readonly ativo = signal(false);
}
