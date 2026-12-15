import { Injectable } from '@angular/core';
import { User } from './../../interfaces/user';
import { BehaviorSubject } from 'rxjs';
import { TokenService } from './token.service';
import { jwtDecode as jwt_decode } from 'jwt-decode';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private usuarioSubject = new BehaviorSubject<User>({});

  constructor(private tokenService: TokenService) {
    this.estaLogado();
  }

  private decodificaJWT(token: string) {
    const usuario = jwt_decode<User & { exp?: number }>(token);
    if (typeof usuario.exp !== 'number' || usuario.exp * 1000 <= Date.now()) {
      throw new Error('Sessão expirada.');
    }
    this.verificarRole(usuario);
    return usuario;
  }

  retornaUsuario() {
    return this.usuarioSubject.asObservable();
  }

  private verificarRole(usuario: User) {
    const rolesPermitidas = ['STUDENT', 'PROFESSOR', 'ADMIN'];
    if (!usuario.role || !rolesPermitidas.includes(usuario.role)) {
      throw new Error('Usuário não tem permissão para acessar esta aplicação');
    }
  }

  salvaToken(token: string) {
    const usuario = this.decodificaJWT(token);
    this.tokenService.salvaToken(token);
    this.usuarioSubject.next(usuario);
  }

  logout() {
    this.tokenService.excluiToken();
    this.usuarioSubject.next({});
  }

  estaLogado() {
    const token = this.tokenService.retornaToken();
    if (!token) return false;
    try {
      this.usuarioSubject.next(this.decodificaJWT(token));
      return true;
    } catch {
      this.logout();
      return false;
    }
  }
}

