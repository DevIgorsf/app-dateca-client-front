import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import {
  EscolhaDeFaculdade, Faculdade, PeriodoDoPlacar, PlacarDasFaculdades, SugestaoDeFaculdade,
} from '../domain/faculdade';

const API = environment.ApiUrl;

@Injectable({ providedIn: 'root' })
export class FaculdadeCliente {
  private readonly http = inject(HttpClient);

  buscar(busca: string) {
    return this.http.get<Faculdade[]>(`${API}/faculdades`, { params: { busca } });
  }

  minha() {
    return this.http.get<EscolhaDeFaculdade>(`${API}/aluno/faculdade`);
  }

  escolher(faculdade: number) {
    return this.http.put<EscolhaDeFaculdade>(`${API}/aluno/faculdade`, { faculdade });
  }

  sugerir(sugestao: SugestaoDeFaculdade) {
    return this.http.put<EscolhaDeFaculdade>(`${API}/aluno/faculdade`, { sugestao });
  }

  sair() {
    return this.http.delete<EscolhaDeFaculdade>(`${API}/aluno/faculdade`);
  }

  placar(periodo: PeriodoDoPlacar) {
    return this.http.get<PlacarDasFaculdades>(`${API}/progresso/faculdades`, { params: { periodo } });
  }
}
