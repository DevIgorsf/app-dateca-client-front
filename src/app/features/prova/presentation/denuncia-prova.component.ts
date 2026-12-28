import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MotivoDenuncia } from 'src/app/interfaces/prova';
import { ProvaService } from 'src/app/service/prova/prova.service';

export const MOTIVOS: Array<{ valor: MotivoDenuncia; rotulo: string }> = [
  { valor: 'OFENSIVO', rotulo: 'Conteúdo ofensivo ou impróprio' },
  { valor: 'ERRADA', rotulo: 'Questão ou gabarito errado' },
  { valor: 'COPIA', rotulo: 'Cópia de material protegido' },
  { valor: 'PROPAGANDA', rotulo: 'Propaganda ou spam' },
  { valor: 'OUTRO', rotulo: 'Outro motivo' },
];

/** Denúncia de uma prova criada por outro aluno. A administração analisa e pode retirá-la. */
@Component({
  selector: 'app-denuncia-prova',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (enviada()) {
      <p class="denuncia__ok" role="status">Denúncia enviada. A administração vai analisar.</p>
    } @else if (!aberta()) {
      <button type="button" class="denuncia__abrir" (click)="aberta.set(true)">Denunciar prova</button>
    } @else {
      <form class="denuncia" (ngSubmit)="enviar()">
        <label>Motivo
          <select name="motivo" [(ngModel)]="motivo" required>
            @for (m of motivos; track m.valor) { <option [ngValue]="m.valor">{{ m.rotulo }}</option> }
          </select>
        </label>
        <label>O que aconteceu{{ motivo === 'OUTRO' ? '' : ' (opcional)' }}
          <textarea name="detalhe" rows="3" maxlength="500" [(ngModel)]="detalhe"></textarea>
        </label>
        @if (erro()) { <p role="alert">{{ erro() }}</p> }
        <button type="submit" [disabled]="enviando() || (motivo === 'OUTRO' && !detalhe.trim())">
          {{ enviando() ? 'Enviando…' : 'Enviar denúncia' }}
        </button>
        <button type="button" (click)="aberta.set(false)">Cancelar</button>
      </form>
    }
  `,
  styles: `
    :host { display: block; margin: 24px 0; }
    .denuncia__abrir { border: 0; background: none; color: var(--app-danger); text-decoration: underline; cursor: pointer; padding: 0; }
    .denuncia { display: grid; gap: 12px; padding: 16px; border: 1px solid var(--app-border-strong); border-radius: var(--app-radius); }
    .denuncia label { display: grid; gap: 4px; }
    .denuncia button { justify-self: start; }
    .denuncia__ok { color: var(--app-brand); }
  `,
})
export class DenunciaProvaComponent {
  private readonly provas = inject(ProvaService);
  readonly prova = input.required<string>();
  readonly motivos = MOTIVOS;
  readonly aberta = signal(false);
  readonly enviando = signal(false);
  readonly enviada = signal(false);
  readonly erro = signal<string | null>(null);
  motivo: MotivoDenuncia = 'OFENSIVO';
  detalhe = '';

  enviar(): void {
    if (this.enviando()) return;
    this.enviando.set(true);
    this.erro.set(null);
    this.provas.denunciar(this.prova(), this.motivo, this.detalhe).subscribe({
      next: () => { this.enviando.set(false); this.enviada.set(true); },
      error: (e: { status: number; error?: { message?: string } }) => {
        this.enviando.set(false);
        if (e.status === 409) { this.enviada.set(true); return; }
        this.erro.set(e.status >= 400 && e.status < 500 && e.error?.message ? e.error.message
          : 'Não foi possível enviar a denúncia. Tente novamente.');
      },
    });
  }
}
