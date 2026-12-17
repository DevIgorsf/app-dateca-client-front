import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { UserService } from './user.service';
import { Observable, tap } from 'rxjs';

const API = environment.ApiUrl;

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly userService = inject(UserService);

  autenticar(usuario: string, senha: string): Observable<HttpResponse<{ token: string; refreshToken: string }>> {
    return this.http.post<{ token: string; refreshToken: string }>(
      `${API}/login`, { login: usuario, password: senha }, { observe: 'response' }
    ).pipe(tap(({ body }) => {
      if (!body?.token) throw new Error('Token ausente na resposta de login.');
      this.userService.salvaToken(body.token, body.refreshToken);
    }));
  }
}
