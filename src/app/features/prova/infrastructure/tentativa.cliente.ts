import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ProvaAluno, ProvaRankingDTO, ResultadoProva, TentativaProva } from 'src/app/interfaces/prova';
import { SEM_AVISO_DE_REDE } from 'src/app/service/auth/auth.interceptor';
import { ProvaService, paraRespostas } from 'src/app/service/prova/prova.service';
import { Escolhas } from '../domain/tentativa';

const API = environment.ApiUrl;

@Injectable({ providedIn: 'root' })
export class TentativaCliente {
  private readonly http = inject(HttpClient);
  private readonly provas = inject(ProvaService);

  abrir(id: string): Observable<ProvaAluno> {
    return this.http.get<ProvaAluno>(`${API}/prova/${id}/questoes/aluno`);
  }

  /** Começa a contar o tempo de uma prova com duração. Idempotente. */
  iniciar(id: string): Observable<ProvaAluno> {
    return this.http.post<ProvaAluno>(`${API}/prova/${id}/iniciar`, {});
  }

  /** Salva no servidor o que foi marcado; é o que vale se o tempo acabar. */
  salvarRascunho(id: string, escolhas: Escolhas, semAviso = false): Observable<TentativaProva> {
    return this.http.put<TentativaProva>(`${API}/prova/${id}/tentativa/respostas`, { respostas: paraRespostas(escolhas) },
      { keepalive: true, context: new HttpContext().set(SEM_AVISO_DE_REDE, semAviso) });
  }

  /** Questões sem resposta podem ficar de fora: contam como erro. */
  responder(id: string, escolhas: Escolhas): Observable<ResultadoProva> {
    return this.http.post<ResultadoProva>(`${API}/prova/${id}/responder`, { respostas: paraRespostas(escolhas) },
      { keepalive: true });
  }

  /** Resultado da prova já respondida pelo aluno logado. */
  resultado(id: string): Observable<ResultadoProva> {
    return this.http.get<ResultadoProva>(`${API}/prova/${id}/resultado`);
  }

  ranking(id: string): Observable<ProvaRankingDTO[]> {
    return this.provas.getRankingProva(id);
  }
}
