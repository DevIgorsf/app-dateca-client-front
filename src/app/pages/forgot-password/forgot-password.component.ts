import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from 'src/environments/environment';
import { AuthLayoutComponent } from '../../shared/auth-layout/auth-layout.component';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['../signin/signin.component.scss'],
  imports: [AuthLayoutComponent, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForgotPasswordComponent {
  private readonly http = inject(HttpClient);
  readonly token = new URLSearchParams(location.hash.slice(1)).get('token');
  readonly loading = signal(false);
  readonly message = signal('');
  readonly done = signal(false);
  login = '';
  password = '';
  confirmation = '';

  constructor() {
    if (this.token) history.replaceState(history.state, '', location.pathname);
  }

  submit() {
    if (this.loading() || this.done()) return;
    if (this.token && this.password !== this.confirmation) {
      this.message.set('As senhas precisam ser iguais.');
      return;
    }
    if (this.token && (!this.password.trim() || new TextEncoder().encode(this.password).length > 72)) {
      this.message.set('Use uma senha com conteúdo e no máximo 72 bytes.');
      return;
    }
    this.loading.set(true);
    this.message.set('');
    const path = this.token ? 'redefinir' : 'recuperar';
    const body = this.token ? { token: this.token, password: this.password } : { login: this.login };
    this.http.post(environment.ApiUrl + '/login/' + path, body).subscribe({
      next: () => {
        this.password = this.confirmation = '';
        this.done.set(true);
        this.loading.set(false);
        this.message.set(this.token ? 'Senha atualizada. Entre com a nova senha.'
          : 'Se a matrícula estiver cadastrada, você receberá um link por e-mail. Ele vale por 15 minutos.');
      },
      error: error => {
        this.loading.set(false);
        this.message.set(error.status === 429 ? 'Muitas tentativas. Aguarde até 15 minutos.'
          : this.token && error.status === 400 ? 'Link inválido ou expirado. Solicite outro link.'
          : 'Não foi possível concluir. Tente novamente mais tarde.');
      }
    });
  }
}
