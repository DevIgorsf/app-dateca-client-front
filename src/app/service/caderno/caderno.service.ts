import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Caderno, ResultadoRevisao, RevisoesHoje } from 'src/app/interfaces/caderno';
import { ProvaAlternative } from 'src/app/interfaces/prova';

const API = `${environment.ApiUrl}/caderno`;

/** Caderno de erros do aluno logado, com revisão espaçada. */
@Injectable({ providedIn: 'root' })
export class CadernoService {
  private readonly http = inject(HttpClient);

  listar(topico?: string): Observable<Caderno> {
    const params = topico ? new HttpParams().set('topico', topico) : undefined;
    return this.http.get<Caderno>(API, { params });
  }

  /** Só a contagem, para o painel. */
  resumo(): Observable<{ revisoesHoje: number }> {
    return this.http.get<{ revisoesHoje: number }>(`${API}/resumo`);
  }

  revisoesDeHoje(): Observable<RevisoesHoje> {
    return this.http.get<RevisoesHoje>(`${API}/revisoes`);
  }

  revisar(itemId: string, respostaEscolhida: ProvaAlternative): Observable<ResultadoRevisao> {
    return this.http.post<ResultadoRevisao>(`${API}/${itemId}/revisao`, { respostaEscolhida });
  }
}
