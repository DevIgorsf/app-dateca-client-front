import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { AsyncPipe } from '@angular/common';
import { MenuLateral } from './menu-lateral';

@Component({
    selector: 'app-sidebar',
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '(document:keydown.escape)': 'menu.fechar()' },
    imports: [RouterLink, MatTooltip, MatIcon, RouterLinkActive, AsyncPipe]
})
export class SidebarComponent {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  readonly menu = inject(MenuLateral);
  readonly usuario$ = this.userService.retornaUsuario();

  /** A administração vê também o menu do aluno, com o perfil de aluno da própria conta. */
  comoAluno(role?: string | null): boolean {
    return role === 'STUDENT' || role === 'ADMIN';
  }

  constructor() {
    this.menu.fechar();
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.menu.fechar());
  }
}
