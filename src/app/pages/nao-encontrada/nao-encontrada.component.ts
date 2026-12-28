import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

/** Endereço que não existe. Dentro da área do aluno o menu continua na tela, e a casca já traz a região principal. */
@Component({
  selector: 'app-nao-encontrada',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.role]': 'publica ? "main" : null' },
  template: `
    <p class="codigo" aria-hidden="true">404</p>
    <h1>Página não encontrada</h1>
    <p>O endereço pode ter mudado ou ter sido digitado errado.</p>
    <a routerLink="/">Voltar ao início</a>
    @if (!publica) {
      <a class="reportar" routerLink="/client/ajuda" [queryParams]="{ tipo: 'PROBLEMA_PLATAFORMA' }">Reportar este problema</a>
    }
  `,
  styles: `
    :host { display: grid; place-content: center; justify-items: center; gap: .75rem; min-height: 70vh; padding: 1.5rem; text-align: center; }
    .codigo { margin: 0; color: var(--app-brand); font-size: 3.5rem; font-weight: 700; line-height: 1; }
    h1 { margin: 0; font-size: 1.5rem; }
    p { margin: 0; color: var(--app-text-muted); }
    a { margin-top: .5rem; padding: .7rem 1.4rem; border-radius: var(--app-radius-sm); background: var(--app-brand); color: var(--app-brand-contrast); text-decoration: none; }
    .reportar { margin: 0; background: none; color: var(--app-brand-strong); text-decoration: underline; }
  `,
})
export class NaoEncontradaComponent {
  readonly publica = inject(ActivatedRoute).snapshot.data['publica'] === true;
}
