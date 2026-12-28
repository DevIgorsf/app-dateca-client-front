import { ChangeDetectionStrategy, Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

/** Imagem de questão, inteira e sem filtro. Tocar nela abre a ampliação em tela cheia. */
@Component({
  selector: 'app-figura',
  imports: [MatIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './figura.component.html',
  styleUrl: './figura.component.scss',
  host: { '(click)': 'isolarClique($event)' },
})
export class FiguraComponent {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly aberta = signal(false);
  readonly tamanhoReal = signal(false);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  abrir(): void {
    this.tamanhoReal.set(false);
    this.aberta.set(true);
    this.dialogo().nativeElement.showModal();
  }

  fechar(): void {
    this.dialogo().nativeElement.close();
  }

  /** Dentro de uma alternativa, ampliar a imagem não pode marcar a resposta. */
  isolarClique(evento: MouseEvent): void {
    evento.preventDefault();
    evento.stopPropagation();
  }
}
