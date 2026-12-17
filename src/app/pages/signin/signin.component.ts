import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationService } from 'src/app/service/notification.service';
import { AuthService } from 'src/app/service/auth/auth.service';


@Component({
    selector: 'app-signin',
    templateUrl: './signin.component.html',
    styleUrls: ['./signin.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class SigninComponent {

  login = '';
  password = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private toastr: NotificationService
  ) {}

  logIn() {
    this.authService.autenticar(this.login, this.password).subscribe({
      next: () => {
        this.router.navigate(['client/dashboard']);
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
