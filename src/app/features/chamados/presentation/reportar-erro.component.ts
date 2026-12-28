import { ChangeDetectionStrategy, Component, ElementRef, inject, input, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { ChamadosFachada } from '../application/chamados.fachada';
import { MOTIVOS, MotivoErro, TEXTO_DO_ERRO } from '../domain/chamados';

/**
 * Botão e janela para reportar erro numa questão. A janela abre sobre a tela, sem navegar: o cronômetro e as respostas
 * da prova continuam como estão.
 */
@Component({
  selector: 'app-reportar-erro',
  imports: [FormsModule, MatIcon, RouterLink],
  providers: [ChamadosFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (enviado(); as id) {
      <p class="enviado" role="status">
        <mat-icon aria-hidden="true" fontIcon="check_circle" /> Erro reportado
        @if (comGabarito()) { · <a [routerLink]="['/client/ajuda/chamados', id]">Acompanhar</a> }
        @else { · acompanhe depois em Ajuda }
      </p>
    } @else {
      <button type="button" class="abrir" [class.abrir--gabarito]="comGabarito()" aria-haspopup="dialog" (click)="abrir()">
        <mat-icon aria-hidden="true" fontIcon="flag" />
        {{ comGabarito() ? 'Reportar erro no gabarito' : 'Reportar erro' }}
      </button>
    }
    <dialog #janela aria-label="Reportar erro na questão" (cancel)="fachada.enviando() && $event.preventDefault()">
      <h2>Reportar erro na questão</h2>
      <p class="nota">Este canal é para erros na questão. Dúvidas sobre a matéria não são respondidas aqui.</p>
      <label class="campo">Onde está o erro?
        <select [ngModel]="motivo()" (ngModelChange)="motivo.set($event)">
          @if (!motivo()) { <option value="" disabled>Escolha</option> }
          @for (m of motivos; track m.valor) { <option [value]="m.valor">{{ m.rotulo }}</option> }
        </select>
      </label>
      <label class="campo">Descreva o erro
        <textarea [maxlength]="maximo" [ngModel]="texto()" (ngModelChange)="texto.set($event)"></textarea>
      </label>
      <p class="nota">Não envie dados que identifiquem pacientes.</p>
      @if (fachada.erro()) { <p class="erro" role="alert">{{ fachada.erro() }}</p> }
      <div class="acoes">
        <button type="button" class="botao" [disabled]="fachada.enviando() || !motivo() || !texto().trim()" (click)="enviar()">
          {{ fachada.enviando() ? 'Enviando…' : 'Enviar' }}
        </button>
        <button type="button" class="botao botao--claro" [disabled]="fachada.enviando()" (click)="janela.close()">Cancelar</button>
      </div>
    </dialog>`,
  styleUrl: './chamados.scss',
  styles: `
    :host { display: block; margin-top: 12px }
    .abrir { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 4px; border: 0; background: none; color: var(--app-text-muted); font: inherit; font-size: .875rem; cursor: pointer }
    .abrir--gabarito { padding: 0 16px; border: 1px solid var(--app-border-strong); border-radius: var(--app-radius-sm); background: var(--app-surface); color: var(--app-text); font-size: 1rem; font-weight: 500 }
    .abrir:hover { color: var(--app-brand-strong); border-color: var(--app-brand) }
    mat-icon { flex: none; width: 20px; height: 20px; font-size: 20px }
    .enviado { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 44px; margin: 0; font-size: .9375rem }
    .enviado mat-icon { color: var(--app-success) }
    .enviado a { color: var(--app-brand-strong) }
    dialog { width: min(92vw, 480px); max-height: 90dvh; box-sizing: border-box; overflow: auto; padding: 24px; border: 1px solid var(--app-border); border-radius: var(--app-radius); background: var(--app-surface); color: var(--app-text); text-align: left }
    dialog::backdrop { background: rgb(0 0 0 / 50%) }
    h2 { margin: 0 0 8px; font-size: 1.2rem }
  `,
})
export class ReportarErroComponent {
  readonly fachada = inject(ChamadosFachada);
  private readonly janela = viewChild.required<ElementRef<HTMLDialogElement>>('janela');

  /** Os tipos antigos do quiz ainda admitem número. */
  readonly questao = input.required<string, string | number>({ transform: String });
  /** A resposta correta está na tela: o botão fica em destaque e o motivo já vem marcado. */
  readonly comGabarito = input(false);
  readonly motivos = MOTIVOS;
  readonly maximo = TEXTO_DO_ERRO;
  readonly motivo = linkedSignal<string, MotivoErro | ''>({ source: this.questao, computation: () => '' });
  readonly texto = linkedSignal<string, string>({ source: this.questao, computation: () => '' });
  readonly enviado = linkedSignal<string, number | null>({ source: this.questao, computation: () => null });

  abrir() {
    if (this.comGabarito() && !this.motivo()) this.motivo.set('GABARITO');
    this.janela().nativeElement.showModal();
  }

  async enviar() {
    const motivo = this.motivo();
    if (!motivo) return;
    const questao = this.questao();
    const id = await this.fachada.abrir({ tipo: 'ERRO_QUESTAO', questao, motivo, texto: this.texto().trim() });
    if (id === null || questao !== this.questao()) return;
    this.enviado.set(id);
    this.janela().nativeElement.close();
  }
}
