import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';

export interface OpcaoComBusca {
  nome: string;
  questoes: number;
}

let proximoId = 0;
const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Campo de escolha para listas longas: digitar filtra as opções. null = sem filtro. */
@Component({
  selector: 'app-campo-com-busca',
  imports: [MatAutocompleteModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- A lista abre ao lado do campo: dentro do label, clicar numa opção clicaria no campo e a reabriria. -->
    <label [attr.for]="id">{{ rotulo() }}</label>
    <input [id]="id" type="text" autocomplete="off" [placeholder]="todas() + ', digite para buscar'" [value]="texto()"
      [matAutocomplete]="lista" (focus)="$any($event.target).select()" (input)="texto.set($any($event.target).value)"
      (blur)="lista.isOpen || descartar()" />
    <mat-autocomplete #lista="matAutocomplete" (optionSelected)="escolher($event.option.value)" (closed)="descartar()">
      <mat-option [value]="''">{{ todas() }}</mat-option>
      @for (item of filtradas(); track item.nome) {
        <mat-option [value]="item.nome">{{ item.nome }} ({{ item.questoes }})</mat-option>
      } @empty {
        <mat-option disabled>Nada encontrado</mat-option>
      }
    </mat-autocomplete>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 6px; font-size: .875rem; }
    label { font-weight: 500; }
    input {
      box-sizing: border-box; width: 100%; min-height: 44px; padding: 0 12px; border: 1px solid var(--app-border-strong);
      border-radius: var(--app-radius-sm); background: var(--app-surface); color: inherit; font: inherit;
      text-overflow: ellipsis;
    }
    input::placeholder { color: var(--app-text-subtle); }
  `,
})
export class CampoComBuscaComponent {
  readonly id = `campo-com-busca-${proximoId++}`;
  readonly rotulo = input.required<string>();
  readonly todas = input.required<string>();
  readonly opcoes = input.required<OpcaoComBusca[]>();
  readonly valor = input<string | null>(null);
  readonly mudou = output<string | null>();

  readonly texto = linkedSignal(() => this.valor() ?? '');
  /** Com o valor atual intacto no campo, mostra a lista inteira. */
  readonly filtradas = computed(() => {
    const busca = this.texto() === (this.valor() ?? '') ? '' : semAcento(this.texto().trim());
    return busca ? this.opcoes().filter(o => semAcento(o.nome).includes(busca)) : this.opcoes();
  });

  /**
   * Texto que não virou escolha volta ao valor atual. Com a lista aberta, espera ela fechar: clicar numa opção tira o
   * foco do campo, e refazer a lista nesse instante tiraria a opção de baixo do ponteiro.
   */
  descartar(): void {
    this.texto.set(this.valor() ?? '');
  }

  escolher(nome: string): void {
    this.texto.set(nome);
    if ((nome || null) !== this.valor()) this.mudou.emit(nome || null);
  }
}
