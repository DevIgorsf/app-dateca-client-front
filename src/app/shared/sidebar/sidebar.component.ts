import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { MenuLateral } from './menu-lateral';
import { GRUPOS_DO_MENU, ITENS_DA_CONTA, derivada, podeVer } from './itens-do-menu';

@Component({
    selector: 'app-sidebar',
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '(document:keydown.escape)': 'menu.fechar()' },
    imports: [CdkTrapFocus, NgTemplateOutlet, RouterLink, MatTooltip, MatIcon, RouterLinkActive]
})
export class SidebarComponent {
  private readonly router = inject(Router);
  private readonly usuario = toSignal(inject(UserService).retornaUsuario());

  readonly menu = inject(MenuLateral);
  readonly derivada = derivada;
  readonly url = signal(this.caminho());

  readonly grupos = computed(() => GRUPOS_DO_MENU
    .map(g => ({ ...g, itens: g.itens.filter(i => podeVer(i, this.usuario()?.role)) }))
    .filter(g => g.itens.length));
  readonly conta = computed(() => ITENS_DA_CONTA.filter(i => podeVer(i, this.usuario()?.role)));

  constructor() {
    this.menu.fechar();
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        this.url.set(this.caminho());
        this.menu.fechar();
      });
  }

  private caminho(): string {
    return this.router.url.split(/[?#]/)[0];
  }
}
