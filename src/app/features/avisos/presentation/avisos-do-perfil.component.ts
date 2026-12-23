import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AvisosDoPerfilFachada } from '../application/avisos-do-perfil.fachada';

/** Conteúdo da seção Notificações do perfil: avisos no celular e o que receber. */
@Component({
  selector: 'app-avisos-do-perfil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AvisosDoPerfilFachada],
  template: `
    <div class="celular" aria-live="polite">
      <h3>No celular</h3>
      @switch (avisos.celular()) {
        @case ('ligado') {
          <p>Este aparelho recebe {{ avisos.noCelular().join(' e ').toLowerCase() }}, mesmo com o app fechado.</p>
          <button type="button" class="link" (click)="avisos.desligarCelular()" [disabled]="avisos.ocupado()">
            Desligar neste aparelho
          </button>
        }
        @case ('desligado') {
          <p>Receba {{ avisos.noCelular().join(' e ').toLowerCase() }} na hora, mesmo com o app fechado.</p>
          <button type="button" class="retry" (click)="avisos.ligarCelular()" [disabled]="avisos.ocupado()">
            {{ avisos.ocupado() ? 'Ativando…' : 'Ativar neste aparelho' }}
          </button>
        }
        @case ('bloqueado') {
          <p>O navegador está bloqueando as notificações do DATECA. Libere nas configurações do site e volte aqui.</p>
        }
        @default {
          <p>Este navegador ou o servidor não oferece notificações no celular. Os avisos continuam no sino.</p>
        }
      }
    </div>

    @if (avisos.carregada()) {
      <fieldset>
        <legend>O que aparece no sino</legend>
        <ul>
          @for (p of avisos.preferencias(); track p.categoria) {
            <li>
              <label>
                <input type="checkbox" [checked]="p.ligada" [disabled]="!p.opcional || avisos.ocupado()"
                  (change)="avisos.alternar(p)" />
                <span>{{ p.rotulo }}</span>
                @if (!p.opcional) { <em>sempre</em> }
              </label>
            </li>
          }
        </ul>
        <p class="nota">Os marcados como “sempre” avisam de algo com prazo e não podem ser desligados.</p>
      </fieldset>
    }

    @if (avisos.erro()) { <p role="alert" class="erro">{{ avisos.erro() }}</p> }
    @if (avisos.aviso()) { <p role="status" class="aviso">{{ avisos.aviso() }}</p> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 1.25rem; }
    h3 { margin: 0 0 0.375rem; font-size: 1rem; font-weight: 600; color: var(--app-text); }
    p { color: var(--app-text-muted); margin: 0; line-height: 1.6; }
    .celular { display: flex; flex-direction: column; align-items: flex-start; gap: 0.5rem; }
    fieldset { border: 0; margin: 0; padding: 0; }
    legend { padding: 0; margin-bottom: 0.5rem; font-size: 1rem; font-weight: 600; color: var(--app-text); }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
    label { display: flex; align-items: center; gap: 0.625rem; color: var(--app-text); font-weight: 400; cursor: pointer; }
    input { width: 1.125rem; height: 1.125rem; accent-color: var(--app-brand); flex: none; }
    input:disabled + span { color: var(--app-text-muted); }
    em { font-style: normal; font-size: 0.75rem; padding: 0.0625rem 0.5rem; border-radius: 999px;
      background: var(--app-surface-hover); color: var(--app-text-muted); }
    .nota { margin-top: 0.75rem; font-size: 0.875rem; }
    .retry { padding: 0.5rem 1rem; border-radius: var(--app-radius-sm); border: 1px solid var(--app-brand);
      background: var(--app-brand); color: #fff; font: inherit; font-weight: 500; cursor: pointer; }
    .link { padding: 0; color: var(--app-brand-strong); background: none; border: 0; font: inherit; font-weight: 500;
      text-decoration: underline; cursor: pointer; }
    button:disabled { opacity: 0.6; cursor: default; }
    .erro { color: var(--app-danger); }
  `,
})
export class AvisosDoPerfilComponent {
  readonly avisos = inject(AvisosDoPerfilFachada);

  constructor() {
    this.avisos.carregar();
  }
}
