import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Duelo } from '../domain/duelo';

const API = environment.ApiUrl + '/duelos';

@Injectable({ providedIn: 'root' })
export class DueloCliente {
  private readonly http = inject(HttpClient);

  /** 204 sem duelo aberto nem terminado há pouco. */
  atual() {
    return this.http.get<Duelo | null>(`${API}/atual`, { observe: 'response' }).pipe(map(r => r.body ?? null));
  }

  desafiar(amigo: string, questoes: number) {
    return this.http.post<Duelo>(API, { amigo, questoes });
  }

  aceitar(id: string) {
    return this.http.post<Duelo>(`${API}/${id}/aceitar`, {});
  }

  recusar(id: string) {
    return this.http.post<Duelo>(`${API}/${id}/recusar`, {});
  }

  cancelar(id: string) {
    return this.http.post<Duelo>(`${API}/${id}/cancelar`, {});
  }

  responder(id: string, numero: number, alternativa: string) {
    return this.http.post<Duelo>(`${API}/${id}/responder`, { numero, alternativa });
  }
}
