import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DueloFachada } from '../application/duelo.fachada';

/** Aviso no início quando um amigo chamou para um duelo ou há um duelo em andamento. Some sem duelo aberto. */
@Component({
  selector: 'app-aviso-duelo',
  imports: [RouterLink],
  providers: [DueloFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fachada.duelo(); as d) {
      @if (d.fase === 'CONVITE' && !d.souDesafiante) {
        <a class="aviso" routerLink="/client/duelo">
          <span><strong>{{ d.oponente.nome }} chamou você para um duelo ao vivo</strong> · {{ d.total }} questões</span>
          <span class="entrar">Ver convite</span>
        </a>
      } @else if (d.fase === 'CONTAGEM' || d.fase === 'PERGUNTA' || d.fase === 'RESULTADO') {
        <a class="aviso" routerLink="/client/duelo">
          <span><strong>Duelo em andamento</strong> com {{ d.oponente.nome }}</span>
          <span class="entrar">Voltar ao duelo</span>
        </a>
      }
    }
  `,
  styles: `
    .aviso { display:flex; align-items:center; gap:.75rem; margin:0 0 1.25rem; padding:1rem 1.25rem; border-radius:var(--app-radius);
      background:var(--app-brand-soft); border:1px solid var(--app-border); color:inherit; text-decoration:none; overflow-wrap:anywhere }
    .entrar { margin-left:auto; font-weight:700; color:var(--app-brand); white-space:nowrap }
  `,
})
export class AvisoDueloComponent {
  readonly fachada = inject(DueloFachada);

  constructor() {
    this.fachada.verificar();
  }
}
