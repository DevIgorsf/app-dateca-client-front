import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NotificationService } from 'src/app/service/notification.service';
import { AuthService } from 'src/app/service/auth/auth.service';
import { destinoLembrado, esquecerDestino, sessaoExpirou } from 'src/app/service/auth/destino';
import { AuthLayoutComponent } from '../../shared/auth-layout/auth-layout.component';
import { FormsModule } from '@angular/forms';
import { MessageComponent } from '../../shared/message/message.component';


@Component({
    selector: 'app-signin',
    templateUrl: './signin.component.html',
    styleUrls: ['./signin.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AuthLayoutComponent, FormsModule, RouterLink, MessageComponent]
})
export class SigninComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastr = inject(NotificationService);

  /** Matrícula de quem acabou de criar a conta. */
  private readonly matricula: unknown = history.state?.matricula;
  readonly aviso = this.matricula ? 'Conta criada. Entre com a senha que você escolheu.'
    : sessaoExpirou() ? 'Sua sessão expirou. Entre de novo para continuar.'
    : destinoLembrado() ? 'Entre para abrir a página que você pediu.' : '';

  login = typeof this.matricula === 'string' ? this.matricula : '';
  password = '';

  logIn() {
    this.authService.autenticar(this.login, this.password).subscribe({
      next: () => {
        const destino = destinoLembrado() ?? '/client/dashboard';
        esquecerDestino();
        void this.router.navigateByUrl(destino);
      },
      error: (error) => {
        if (error.status === 429) {
          this.toastr.error('Muitas tentativas. Aguarde até 15 minutos antes de tentar novamente.');
        } else if (error.status === 401 || error.status === 403) {
          this.toastr.error('Acesso negado. Verifique suas credenciais.');
        } else if (error.status === 0) {
          this.toastr.error('Serviço temporariamente indisponível.');
        } else {
          this.toastr.error(error.message);
        }
      },
    });
  }
}
