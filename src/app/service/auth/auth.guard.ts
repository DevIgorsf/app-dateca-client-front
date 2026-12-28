import { Injectable, inject } from '@angular/core';
import { CanMatch, Router, UrlTree } from '@angular/router';
import { lembrarDestino } from './destino';
import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanMatch {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  canMatch(): boolean | UrlTree {
    if (this.userService.estaLogado()) return true;
    lembrarDestino(this.router.currentNavigation()?.extractedUrl.toString() ?? '');
    return this.router.parseUrl('/login');
  }
}
