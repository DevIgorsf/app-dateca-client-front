import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisosDoPerfilComponent } from './avisos-do-perfil.component';

/** Tela para escolher o que receber no sino e neste aparelho. */
@Component({
  selector: 'app-configurar-avisos',
  imports: [RouterLink, AvisosDoPerfilComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <div class="conteudo">
        <a class="voltar" routerLink="/client/notificacoes">← Notificações</a>
        <h1>Configurar notificações</h1>
        <p>Escolha o que você quer receber. As mudanças são salvas na hora e valem para os próximos avisos.</p>
        <app-avisos-do-perfil />
      </div>
    </div>
  `,
  styleUrl: './configurar-avisos.component.scss',
})
export class ConfigurarAvisosComponent {}
