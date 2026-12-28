import { HttpClient } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-relato',
  imports: [FormsModule],
  template: `
    <button type="button" class="abrir" (click)="modal.showModal()" aria-haspopup="dialog">
      {{ enviado() ? 'Relato enviado · Atualizar' : 'Informar erro na questão' }}
    </button>
    <dialog #modal aria-label="Informar erro na questão" (cancel)="enviando() && $event.preventDefault()">
      <h2>Informar erro na questão</h2>
      <label>Onde está o problema?
        <select [(ngModel)]="motivo">
          @for (tipo of tipos; track tipo) { <option>{{ tipo }}</option> }
        </select>
      </label>
      <label>Descreva o erro
        <textarea rows="5" maxlength="1200" [(ngModel)]="descricao"></textarea>
      </label>
      <p>Um novo envio atualiza o relato. As decisões já publicadas ficam em Correções.</p>
      @if (erro()) { <p role="alert">Não foi possível enviar. Tente novamente.</p> }
      <button type="button" [disabled]="enviando()" (click)="modal.close()">Cancelar</button>
      <button type="button" [disabled]="enviando() || !descricao.trim()" (click)="enviar(modal)">Enviar relato</button>
    </dialog>`,
  styles: `
    .abrir { background:none; color:inherit; text-decoration:underline; border:none; margin:6px 0 14px; cursor:pointer }
    dialog { width:min(92vw,460px); box-sizing:border-box; border:1px solid var(--app-border); border-radius:var(--app-radius); padding:24px; text-align:left; background:var(--app-surface); color:var(--app-text) }
    dialog::backdrop { background:rgb(0 0 0 / 50%) }
    h2 { font-size:1.2rem }
    select, textarea { display:block; width:100%; margin:6px 0 16px; padding:8px; box-sizing:border-box; border:1px solid var(--app-border-strong); border-radius:var(--app-radius-sm); background:var(--app-surface); color:inherit; font:inherit }
    dialog button { min-height:40px; padding:8px 16px; border:1px solid var(--app-border-strong); border-radius:var(--app-radius-sm); background:none; color:inherit; font:inherit; cursor:pointer; margin-right:8px }
    dialog button:last-child { background:var(--app-brand); color:var(--app-brand-contrast) }
    button:disabled { opacity:.55 }
  `
})
export class RelatoComponent {
  private http = inject(HttpClient);
  questao = input.required<string | number>();
  tipos = ['Gabarito', 'Enunciado', 'Alternativas', 'Imagem', 'Outro'];
  motivo = this.tipos[0];
  descricao = '';
  enviado = signal(false);
  enviando = signal(false);
  erro = signal(false);

  async enviar(modal: HTMLDialogElement) {
    this.enviando.set(true);
    this.erro.set(false);
    try {
      await firstValueFrom(this.http.post(environment.ApiUrl + '/questao/editorial/' + this.questao() + '/relatar',
        { motivo: this.motivo, descricao: this.descricao.trim() }));
      this.enviado.set(true);
      modal.close();
    } catch { this.erro.set(true); }
    finally { this.enviando.set(false); }
  }
}
