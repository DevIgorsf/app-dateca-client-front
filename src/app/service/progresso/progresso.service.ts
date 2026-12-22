import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Conquista, LigaDaTurma, MetaDaTurma, MetaSemanal, Progresso, RankingDePontos, RankingSemanal } from 'src/app/interfaces/progresso';

const API = `${environment.ApiUrl}/progresso`;

/** Sequência de estudo, meta semanal, conquistas e rankings do aluno logado: amigos na semana, mês e liga da turma. */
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

  rankingMensal(): Observable<RankingDePontos> {
    return this.http.get<RankingDePontos>(`${API}/ranking-mensal`);
  }

  /** Sem turma, a API escolhe a primeira do aluno. */
  liga(turma?: string): Observable<LigaDaTurma> {
    return this.http.get<LigaDaTurma>(`${API}/liga`, { params: turma ? { turma } : {} });
  }

  metaDaTurma(turma: string): Observable<MetaDaTurma> {
    return this.http.get<MetaDaTurma>(`${API}/liga/meta`, { params: { turma } });
  }
}
