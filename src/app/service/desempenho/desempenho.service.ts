import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Evolucao } from 'src/app/interfaces/desempenho';
import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class DesempenhoService {
  private readonly http = inject(HttpClient);

  /** Evolução do aluno logado; o backend identifica o aluno pelo token. */
  evolucao(semanas: number, atual = false): Observable<Evolucao> {
    let params = new HttpParams().set('semanas', semanas);
    if (atual) params = params.set('atual', true);
    return this.http.get<Evolucao>(`${environment.ApiUrl}/desempenho/evolucao`, { params });
  }
}
