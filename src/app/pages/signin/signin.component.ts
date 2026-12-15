import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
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
export class SigninComponent implements OnInit {

  login = '';
  password = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private toastr: NotificationService
  ) {}

  ngOnInit(): void {}

  logIn() {
    this.authService.autenticar(this.login, this.password).subscribe({
      next: () => {
        this.router.navigate(['client/dashboard']);
      },
      error: (error) => {
        if (error.status === 403) {
          this.toastr.error('Acesso negado. Verifique suas credenciais.');
        } else if (error.status !== 0) {
          // status 0 (API fora do ar) já exibe mensagem própria no AuthInterceptor
          this.toastr.error(error.message);
        }
      },
    });
  }
}
