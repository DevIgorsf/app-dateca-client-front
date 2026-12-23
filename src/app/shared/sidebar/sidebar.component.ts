import { Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { UserService } from 'src/app/service/auth/user.service';
import { PushNavegador } from 'src/app/features/avisos/infrastructure/push.navegador';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { AsyncPipe } from '@angular/common';

const STORAGE_KEY = 'sidebar_collapsed';

@Component({
    selector: 'app-sidebar',
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, MatTooltip, MatIcon, RouterLinkActive, AsyncPipe]
})
export class SidebarComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly push = inject(PushNavegador);

  collapsed = false;
  readonly usuario$ = this.userService.retornaUsuario();

  ngOnInit(): void {
    this.collapsed = window.matchMedia('(max-width: 767px)').matches || localStorage.getItem(STORAGE_KEY) === 'true';
  }

  toggle(): void {
    this.collapsed = !this.collapsed;
    localStorage.setItem(STORAGE_KEY, String(this.collapsed));
  }

  logout(): void {
    // Quem sai num aparelho compartilhado deixa de receber os avisos nele.
    void this.push.cancelar().catch(() => undefined);
    this.userService.logout();
    this.router.navigate(['']);
  }
}
