import { Injectable, inject } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter } from 'rxjs';

/**
 * Avisa quando há versão nova do app. O app instalado abre a versão guardada no aparelho; a nova só entra
 * quando a pessoa toca em Atualizar, para não recarregar no meio de uma prova.
 */
@Injectable({ providedIn: 'root' })
export class AtualizacaoDoApp {
  private readonly sw = inject(SwUpdate);
  private readonly snackBar = inject(MatSnackBar);

  iniciar(recarregar: () => void = () => document.location.reload()): void {
    if (!this.sw.isEnabled) return;
    this.sw.versionUpdates
      .pipe(filter(evento => evento.type === 'VERSION_READY'))
      .subscribe(() => {
        this.snackBar.open('Há uma versão nova do DATECA.', 'Atualizar', { verticalPosition: 'bottom' })
          .onAction().subscribe(() => recarregar());
      });
    // Parte do app guardado sumiu do aparelho: só recarregando para voltar a funcionar.
    this.sw.unrecoverable.subscribe(() => {
      this.snackBar.open('O DATECA precisa recarregar para continuar.', 'Recarregar', { verticalPosition: 'bottom' })
        .onAction().subscribe(() => recarregar());
    });
  }
}
