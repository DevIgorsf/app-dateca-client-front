import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { MeuPlano } from '../domain/plano';

@Injectable({ providedIn: 'root' })
export class PlanoCliente {
  private readonly http = inject(HttpClient);

  meu() {
    return this.http.get<MeuPlano>(environment.ApiUrl + '/acessos/me');
  }
}
