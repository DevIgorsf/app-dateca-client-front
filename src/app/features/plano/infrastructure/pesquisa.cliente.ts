import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { PesquisaPiloto } from '../domain/plano';

const API = environment.ApiUrl + '/piloto/pesquisa';

@Injectable({ providedIn: 'root' })
export class PesquisaCliente {
  private readonly http = inject(HttpClient);

  consultar() {
    return this.http.get<PesquisaPiloto>(API);
  }

  responder(faixa: number | null, comentario: string) {
    return this.http.post<void>(API, { faixa, comentario: comentario.trim() || null });
  }
}
