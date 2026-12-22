import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AulaAoVivoFachada } from '../application/aula-ao-vivo.fachada';

/** Aviso no início quando uma turma do aluno está em aula ao vivo. Some sem aula. */
@Component({
  selector: 'app-aviso-ao-vivo',
  imports: [RouterLink],
  providers: [AulaAoVivoFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fachada.aula(); as a) {
      @if (a.fase !== 'ENCERRADA') {
        <a class="aviso" routerLink="/client/ao-vivo">
          <span class="ponto" aria-hidden="true"></span>
          <span><strong>Aula ao vivo agora</strong> · {{ a.titulo }} · {{ a.turma }}</span>
          <span class="entrar">Entrar</span>
        </a>
      }
    }
  `,
  styles: `
    .aviso { display:flex; align-items:center; gap:.75rem; margin:0 0 1.25rem; padding:1rem 1.25rem; border-radius:14px;
      background:#b3261e14; border:1px solid #b3261e55; color:inherit; text-decoration:none; overflow-wrap:anywhere }
    .ponto { flex:none; width:.75rem; height:.75rem; border-radius:50%; background:#d93025 }
    .entrar { margin-left:auto; font-weight:700; color:#b3261e }
  `,
})
export class AvisoAoVivoComponent {
  readonly fachada = inject(AulaAoVivoFachada);

  constructor() {
    this.fachada.verificar();
  }
}
