import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';
import { PushNavegador } from 'src/app/features/avisos/infrastructure/push.navegador';
import { InstalacaoNavegador } from 'src/app/features/app-instalado/infrastructure/instalacao.navegador';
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
  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  readonly instalacao = inject(InstalacaoNavegador);

  collapsed = false;
  /** No celular o menu aberto fica por cima da página, como gaveta, e fecha ao navegar. */
  celular = false;
  readonly usuario$ = this.userService.retornaUsuario();

  /** A administração vê também o menu do aluno, com o perfil de aluno da própria conta. */
  comoAluno(role?: string | null): boolean {
    return role === 'STUDENT' || role === 'ADMIN';
  }

  ngOnInit(): void {
    this.celular = window.matchMedia('(max-width: 767px)').matches;
    this.collapsed = this.celular || localStorage.getItem(STORAGE_KEY) === 'true';
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.celular && !this.collapsed) {
          this.collapsed = true;
          this.cdr.markForCheck();
        }
      });
  }

  toggle(): void {
    this.collapsed = !this.collapsed;
    if (!this.celular) localStorage.setItem(STORAGE_KEY, String(this.collapsed));
  }

  async instalar(): Promise<void> {
    if (this.instalacao.modo() === 'ios') {
      this.snackBar.open('Toque em Compartilhar e depois em "Adicionar à Tela de Início".', 'Entendi',
        { duration: 12000, verticalPosition: 'bottom' });
      return;
    }
    await this.instalacao.instalar();
    this.cdr.markForCheck();
  }

  logout(): void {
    // Quem sai num aparelho compartilhado deixa de receber os avisos nele.
    void this.push.cancelar().catch(() => undefined);
    this.userService.logout();
    this.router.navigate(['']);
  }
}
