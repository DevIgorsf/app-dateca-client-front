import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { HttpParams } from '@angular/common/http';
import { BancoParaProva, DesafioRapidoCriado, MotivoDenuncia, ProvaAlternative, ProvaDetalheDTO, ProvaForm, ProvaRankingDTO, ProvaResumoDTO } from 'src/app/interfaces/prova';
import { FiltroSimulado } from 'src/app/interfaces/simulado';

const API = environment.ApiUrl;

export const DISCIPLINAS = [
  'Clínica médica',
  'Cirurgia',
  'Pediatria',
  'Ginecologia e obstetrícia',
  'Medicina preventiva e social',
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

  /** Sorteia as questões do banco, publica para os amigos e já começa o tempo do autor. */
  desafioRapido(questoes: 5 | 10): Observable<DesafioRapidoCriado> {
    return this.http.post<DesafioRapidoCriado>(`${API}/prova/desafio-rapido`, { questoes });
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

  /** Banco oficial para montar a prova, sem o gabarito. Só os filtros preenchidos vão na consulta. */
  banco(filtro: Partial<FiltroSimulado>, texto: string, pagina: number): Observable<BancoParaProva> {
    let params = new HttpParams().set('pagina', pagina);
    for (const [campo, valor] of Object.entries(filtro)) {
      if (valor !== null && valor !== undefined && valor !== '') params = params.set(campo, String(valor));
    }
    if (texto.trim()) params = params.set('texto', texto.trim());
    return this.http.get<BancoParaProva>(`${API}/prova/banco`, { params });
  }

  denunciar(id: string, motivo: MotivoDenuncia, detalhe: string): Observable<void> {
    return this.http.post<void>(`${API}/prova/${id}/denuncia`, { motivo, detalhe: detalhe.trim() || null });
  }
}
