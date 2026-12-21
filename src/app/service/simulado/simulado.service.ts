import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ProvaAlternative } from 'src/app/interfaces/prova';
import { FiltroSimulado, OpcoesSimulado, Simulado, SimuladoForm, SimuladoResumo } from 'src/app/interfaces/simulado';
import { SEM_AVISO_DE_REDE } from '../auth/auth.interceptor';
import { paraRespostas } from '../prova/prova.service';

const API = `${environment.ApiUrl}/simulado`;

/** Simulados de treino: não entram em ranking e podem ser refeitos. */
@Injectable({ providedIn: 'root' })
export class SimuladoService {
  private readonly http = inject(HttpClient);

  listar(): Observable<SimuladoResumo[]> {
    return this.http.get<SimuladoResumo[]>(API);
  }

  opcoes(filtro: FiltroSimulado): Observable<OpcoesSimulado> {
    let params = new HttpParams();
    for (const [nome, valor] of Object.entries(filtro)) if (valor) params = params.set(nome, valor);
    return this.http.get<OpcoesSimulado>(`${API}/opcoes`, { params });
  }

  criar(form: SimuladoForm): Observable<Simulado> {
    return this.http.post<Simulado>(API, form);
  }

  buscar(id: string): Observable<Simulado> {
    return this.http.get<Simulado>(`${API}/${id}`);
  }

  salvarRascunho(id: string, escolhas: Record<string, ProvaAlternative>, semAviso = false): Observable<{ rascunhoSalvoEm: string }> {
    return this.http.put<{ rascunhoSalvoEm: string }>(`${API}/${id}/respostas`, { respostas: paraRespostas(escolhas) },
      { keepalive: true, context: new HttpContext().set(SEM_AVISO_DE_REDE, semAviso) });
  }

  finalizar(id: string, escolhas: Record<string, ProvaAlternative>): Observable<Simulado> {
    return this.http.post<Simulado>(`${API}/${id}/finalizar`, { respostas: paraRespostas(escolhas) },
      { keepalive: true });
  }

  refazer(id: string): Observable<Simulado> {
    return this.http.post<Simulado>(`${API}/${id}/refazer`, {});
  }
}
