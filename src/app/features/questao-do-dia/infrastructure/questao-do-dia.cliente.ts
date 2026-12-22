import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { QuestaoDoDia } from '../domain/questao-do-dia';

const API = environment.ApiUrl + '/questao/do-dia';

@Injectable({ providedIn: 'root' })
export class QuestaoDoDiaCliente {
  private readonly http = inject(HttpClient);

  hoje() {
    return this.http.get<QuestaoDoDia>(API);
  }

  responder(resposta: string) {
    return this.http.post<QuestaoDoDia>(`${API}/responder`, { resposta });
  }
}
