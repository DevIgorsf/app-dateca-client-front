import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { FiguraComponent } from 'src/app/shared/components/figura/figura.component';
import { ChamadosFachada } from '../application/chamados.fachada';

@Component({
  selector: 'app-imagem-do-chamado',
  imports: [FiguraComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (endereco(); as url) { <app-figura [src]="url" [alt]="descricao()" /> }
    @else if (falhou()) { <button type="button" (click)="carregar()">Imagem não carregada. Tentar de novo</button> }
    @else { <span role="status">Carregando imagem…</span> }`,
  styles: `
    :host { display: block; max-width: 20rem; margin-top: .5rem }
    button { min-height: 40px; padding: 0; border: 0; background: none; color: var(--app-brand-strong); font: inherit; text-decoration: underline; cursor: pointer }
  `,
})
export class ImagemDoChamadoComponent implements OnInit {
  private readonly fachada = inject(ChamadosFachada);
  readonly chamado = input.required<number>();
  readonly anexo = input.required<number>();
  readonly descricao = input.required<string>();
  readonly endereco = signal('');
  readonly falhou = signal(false);
  private saiu = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.saiu = true;
      if (this.endereco()) URL.revokeObjectURL(this.endereco());
    });
  }

  ngOnInit() {
    void this.carregar();
  }

  async carregar() {
    this.falhou.set(false);
    try {
      const imagem = await this.fachada.imagem(this.chamado(), this.anexo());
      if (!this.saiu) this.endereco.set(URL.createObjectURL(imagem));
    } catch {
      this.falhou.set(true);
    }
  }
}
