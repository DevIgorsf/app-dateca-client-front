import { Injectable, inject } from '@angular/core';
import { CanMatch, Router, UrlTree } from '@angular/router';
import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class LoginGuard implements CanMatch {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  canMatch(): boolean | UrlTree {
    return this.userService.estaLogado() ? this.router.parseUrl('/client/dashboard') : true;
  }
}
