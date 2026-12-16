import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Conquista, MetaSemanal, Progresso, RankingSemanal } from 'src/app/interfaces/progresso';

const API = `${environment.ApiUrl}/progresso`;

/** Sequência de estudo, meta semanal, conquistas e ranking semanal com os amigos do aluno logado. */
@Injectable({ providedIn: 'root' })
export class ProgressoService {
  private readonly http = inject(HttpClient);

  progresso(): Observable<Progresso> {
    return this.http.get<Progresso>(API);
  }

  conquistas(): Observable<Conquista[]> {
    return this.http.get<Conquista[]>(`${API}/conquistas`);
  }

  definirMeta(questoes: number): Observable<MetaSemanal> {
    return this.http.put<MetaSemanal>(`${API}/meta`, { questoes });
  }

  rankingSemanal(): Observable<RankingSemanal> {
    return this.http.get<RankingSemanal>(`${API}/ranking-semanal`);
  }
}
