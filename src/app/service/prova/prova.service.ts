import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ProvaAluno, ProvaAlternative, ResultadoProva, ProvaDetalheDTO, ProvaForm, ProvaRankingDTO, ProvaResumoDTO } from 'src/app/interfaces/prova';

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

@Injectable({
  providedIn: 'root'
})
export class ProvaService {

  constructor(
    private http: HttpClient,
  ) { }

  publicas(): Observable<ProvaResumoDTO[]> {
    return this.http.get<ProvaResumoDTO[]>(`${API}/prova/publicas`);
  }

  paraAluno(id: string): Observable<ProvaAluno> {
    return this.http.get<ProvaAluno>(`${API}/prova/${id}/questoes/aluno`);
  }

  responder(id: string, escolhas: Record<string, ProvaAlternative>): Observable<ResultadoProva> {
    const respostas = Object.entries(escolhas).map(([provaQuestaoId, respostaEscolhida]) =>
      ({ provaQuestaoId, respostaEscolhida }));
    return this.http.post<ResultadoProva>(`${API}/prova/${id}/responder`, { respostas });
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
