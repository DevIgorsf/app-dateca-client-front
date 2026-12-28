import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { UserService } from 'src/app/service/auth/user.service';
import { PushNavegador } from 'src/app/features/avisos/infrastructure/push.navegador';
import { StudentService } from 'src/app/service/student/student.service';
import { SinoNotificacoesComponent } from '../components/sino-notificacoes/sino-notificacoes.component';
import { InstalacaoNavegador } from 'src/app/features/app-instalado/infrastructure/instalacao.navegador';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButton } from '@angular/material/button';
import { MatMenuTrigger, MatMenu, MatMenuItem } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';
import { AsyncPipe } from '@angular/common';
import { MenuLateral } from '../sidebar/menu-lateral';

@Component({
    selector: 'app-navbar',
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, SinoNotificacoesComponent, MatButton, MatMenuTrigger, MatIcon, MatMenu, MatMenuItem, AsyncPipe]
})
export class NavbarComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly push = inject(PushNavegador);
  private readonly studentService = inject(StudentService);

  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly instalacao = inject(InstalacaoNavegador);

  readonly menu = inject(MenuLateral);
  user$ = this.userService.retornaUsuario();
  readonly nome = this.studentService.nome;

  ngOnInit(): void {
    this.nome.set('');
    this.studentService.getStudent().subscribe({ error: () => this.nome.set('') });
  }

  getFirstName(fullName: string | undefined): string | undefined {
    if (!fullName) return undefined;
    const firstName = fullName.split(' ')[0];
    return firstName;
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

  logout() {
    // Quem sai num aparelho compartilhado deixa de receber os avisos nele.
    void this.push.cancelar().catch(() => undefined);
    this.userService.logout();
    this.router.navigate(['']);
  }

}
