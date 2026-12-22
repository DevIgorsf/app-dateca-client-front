import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { ConviteAberto, Minha } from '../domain/instituicao';

const API = environment.ApiUrl + '/convites';

@Injectable({ providedIn: 'root' })
export class InstituicaoCliente {
  private readonly http = inject(HttpClient);

  minha() {
    return this.http.get<Minha>(API);
  }

  aceitar(convite: number) {
    return this.http.post<Minha>(`${API}/${convite}/aceitar`, null);
  }

  recusar(convite: number) {
    return this.http.post<Minha>(`${API}/${convite}/recusar`, null);
  }

  sair() {
    return this.http.post<Minha>(`${API}/sair`, null);
  }

  abrir(token: string) {
    return this.http.post<ConviteAberto>(`${API}/abrir`, { token });
  }
}
