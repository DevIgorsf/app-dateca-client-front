import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ProvaAluno, ProvaAlternative, ResultadoProva, TentativaProva, ProvaDetalheDTO, ProvaForm, ProvaRankingDTO, ProvaResumoDTO } from 'src/app/interfaces/prova';

const API = environment.ApiUrl;

export const DISCIPLINAS = [
  'Matemática',
  'Física',
  'Química',
  'Biologia',
  'Português',
  'História',
  'Geografia',
  'Inglês',
  'Programação',
  'Estatística',
  'Filosofia',
  'Sociologia',
];

export function paraRespostas(escolhas: Record<string, ProvaAlternative>) {
  return Object.entries(escolhas).map(([provaQuestaoId, respostaEscolhida]) => ({ provaQuestaoId, respostaEscolhida }));
}

@Injectable({
  providedIn: 'root'
})
export class ProvaService {
  private readonly http = inject(HttpClient);

  publicas(): Observable<ProvaResumoDTO[]> {
    return this.http.get<ProvaResumoDTO[]>(`${API}/prova/publicas`);
  }

  paraAluno(id: string): Observable<ProvaAluno> {
    return this.http.get<ProvaAluno>(`${API}/prova/${id}/questoes/aluno`);
  }

  /** Começa a contar o tempo de uma prova com duração. Idempotente. */
  iniciar(id: string): Observable<ProvaAluno> {
    return this.http.post<ProvaAluno>(`${API}/prova/${id}/iniciar`, {});
  }

  /** Salva no servidor o que foi marcado; é o que vale se o tempo acabar. */
  salvarRascunho(id: string, escolhas: Record<string, ProvaAlternative>): Observable<TentativaProva> {
    return this.http.put<TentativaProva>(`${API}/prova/${id}/tentativa/respostas`, { respostas: paraRespostas(escolhas) });
  }

  /** Questões sem resposta podem ficar de fora: contam como erro. */
  responder(id: string, escolhas: Record<string, ProvaAlternative>): Observable<ResultadoProva> {
    return this.http.post<ResultadoProva>(`${API}/prova/${id}/responder`, { respostas: paraRespostas(escolhas) });
  }

  /** Resultado da prova já respondida pelo aluno logado. */
  resultado(id: string): Observable<ResultadoProva> {
    return this.http.get<ResultadoProva>(`${API}/prova/${id}/resultado`);
  }

  getMinhasProvas(): Observable<ProvaResumoDTO[]> {
    return this.http.get<ProvaResumoDTO[]>(`${API}/prova/minhas`);
  }

  getProva(id: string): Observable<ProvaDetalheDTO> {
    return this.http.get<ProvaDetalheDTO>(`${API}/prova/${id}`);
  }

  /** Ranking da prova, ordenado pelo total de acertos. Só disponível quando `rankingDisponivel`. */
  getRankingProva(id: string): Observable<ProvaRankingDTO[]> {
    return this.http.get<ProvaRankingDTO[]>(`${API}/prova/${id}/ranking`);
  }

  criarProva(form: ProvaForm): Observable<ProvaDetalheDTO> {
    return this.http.post<ProvaDetalheDTO>(`${API}/prova`, form);
  }

  atualizarProva(id: string, form: ProvaForm): Observable<ProvaDetalheDTO> {
    return this.http.put<ProvaDetalheDTO>(`${API}/prova/${id}`, form);
  }

  excluirProva(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/prova/${id}`);
  }
}
