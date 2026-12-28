import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AvisosDoPerfilFachada } from '../application/avisos-do-perfil.fachada';

/** Avisos no celular e o que receber, por assunto. Conteúdo da tela de configuração. */
@Component({
  selector: 'app-avisos-do-perfil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AvisosDoPerfilFachada],
  template: `
    <div class="celular" aria-live="polite">
      <h2>Neste aparelho</h2>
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
      @for (g of avisos.grupos(); track g.titulo) {
        <fieldset>
          <legend>{{ g.titulo }}</legend>
          <ul>
            @for (p of g.itens; track p.categoria) {
              <li>
                <label>
                  <span class="nome">{{ p.rotulo }}
                    @if (!p.opcional) { <em>sempre</em> }
                    @if (p.celular) { <em>também no celular</em> }
                  </span>
                  <!-- Volta ao valor salvo até o servidor confirmar: se falhar, a chave não mente. -->
                  <input #chave type="checkbox" role="switch" [checked]="p.ligada" [disabled]="!p.opcional"
                    (change)="chave.checked = p.ligada; avisos.alternar(p)" />
                </label>
              </li>
            }
          </ul>
        </fieldset>
      }
      <p class="nota">Os marcados como “sempre” não podem ser desligados: avisam de prazos ou de mudanças no seu acesso.</p>
    }

    @if (avisos.erro()) { <p role="alert" class="erro">{{ avisos.erro() }}</p> }
    @if (avisos.aviso()) { <p role="status" class="aviso">{{ avisos.aviso() }}</p> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 1.25rem; }
    h2, legend { margin: 0; font-size: 1rem; font-weight: 600; color: var(--app-text); }
    p { color: var(--app-text-muted); margin: 0; line-height: 1.6; }
    .celular, fieldset { margin: 0; padding: 1rem 1.25rem; background: var(--app-surface);
      border: 1px solid var(--app-border); border-radius: var(--app-radius); }
    .celular { display: flex; flex-direction: column; align-items: flex-start; gap: 0.5rem; }
    legend { float: left; width: 100%; padding: 0 0 0.25rem; }
    ul { clear: both; list-style: none; margin: 0; padding: 0; }
    li + li { border-top: 1px solid var(--app-border); }
    label { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 48px;
      color: var(--app-text); cursor: pointer; }
    label:has(input:disabled) { color: var(--app-text-muted); cursor: default; }
    input { appearance: none; position: relative; flex: none; width: 44px; height: 24px; margin: 0; border-radius: 999px;
      background: var(--app-text-subtle); cursor: inherit; transition: background var(--app-transition); }
    input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%;
      background: #fff; transition: transform var(--app-transition); }
    input:checked { background: var(--app-brand); }
    input:checked::after { transform: translateX(20px); }
    input:disabled { opacity: 0.5; }
    input:focus-visible, button:focus-visible { outline: 2px solid var(--app-brand); outline-offset: 2px; }
    em { display: inline-block; margin-left: 0.25rem; font-style: normal; font-size: 0.75rem; padding: 0.0625rem 0.5rem;
      border-radius: 999px; background: var(--app-surface-hover); color: var(--app-text-muted); }
    .nota { font-size: 0.875rem; }
    .retry { padding: 0.5rem 1rem; border-radius: var(--app-radius-sm); border: 1px solid var(--app-brand);
      background: var(--app-brand); color: var(--app-brand-contrast); font: inherit; font-weight: 500; cursor: pointer; }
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
