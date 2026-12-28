import { ChangeDetectionStrategy, Component, model, signal } from '@angular/core';
import { recusaDasImagens } from '../domain/chamados';

/** Escolha opcional de imagens. Uma seleção recusada não apaga as anteriores. */
@Component({
  selector: 'app-escolha-de-imagens',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label>Imagens (opcional)
      <input #campo type="file" multiple accept="image/png,image/jpeg,image/webp" (change)="escolher(campo)">
    </label>
    <small>Até 3 imagens PNG, JPG ou WebP de 5 MB. Não envie dados que identifiquem pacientes.</small>
    @if (recusa()) { <p role="alert">{{ recusa() }}</p> }
    @if (imagens().length) {
      <ul>
        @for (imagem of imagens(); track $index) {
          <li>{{ imagem.name }}
            <button type="button" [attr.aria-label]="'Retirar ' + imagem.name" (click)="retirar($index)">Retirar</button></li>
        }
      </ul>
    }`,
  styles: `
    :host { display: block; margin-bottom: 1rem }
    label { display: block; font-weight: 600 }
    input { display: block; max-width: 100%; margin: .375rem 0; font: inherit; font-weight: 400 }
    small { color: var(--app-text-muted) }
    ul { margin: .5rem 0 0; padding: 0; list-style: none; overflow-wrap: anywhere }
    li button { min-height: 40px; border: 0; background: none; color: var(--app-danger); font: inherit; text-decoration: underline; cursor: pointer }
    [role=alert] { margin: .5rem 0 0; color: var(--app-danger) }
  `,
})
export class EscolhaDeImagensComponent {
  readonly imagens = model<File[]>([]);
  readonly recusa = signal('');

  escolher(campo: HTMLInputElement) {
    const juntas = [...this.imagens(), ...Array.from(campo.files ?? [])];
    campo.value = '';
    this.recusa.set(recusaDasImagens(juntas));
    if (!this.recusa()) this.imagens.set(juntas);
  }

  retirar(indice: number) {
    this.recusa.set('');
    this.imagens.update(lista => lista.filter((_, i) => i !== indice));
  }
}
