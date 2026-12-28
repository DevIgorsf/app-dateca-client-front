import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Chamado, NovoChamado, PaginaDeChamados, QuestaoDoChamado } from '../domain/chamados';

const API = `${environment.ApiUrl}/chamados`;

function formulario(dados: object, imagens: File[]): FormData {
  const corpo = new FormData();
  corpo.append('dados', new Blob([JSON.stringify(dados)], { type: 'application/json' }));
  imagens.forEach(imagem => corpo.append('anexos', imagem));
  return corpo;
}

@Injectable({ providedIn: 'root' })
export class ChamadosCliente {
  private readonly http = inject(HttpClient);

  abrir(chamado: NovoChamado, imagens: File[]) {
    return this.http.post<{ id: number }>(API, formulario(chamado, imagens)).pipe(map(r => r.id));
  }

  listar(pagina: number, tamanho: number) {
    return this.http.get<PaginaDeChamados>(API, { params: { page: pagina, size: tamanho } });
  }

  questoesRecentes() {
    return this.http.get<QuestaoDoChamado[]>(`${API}/questoes-recentes`);
  }

  detalhe(id: number) {
    return this.http.get<Chamado>(`${API}/${id}`);
  }

  responder(id: number, texto: string, imagens: File[]) {
    return this.http.post<Chamado>(`${API}/${id}/mensagens`, formulario({ texto }, imagens));
  }

  reabrir(id: number, texto: string, imagens: File[]) {
    return this.http.post<Chamado>(`${API}/${id}/reabrir`, formulario({ texto }, imagens));
  }

  /** A imagem exige o token, por isso não vai direto no endereço do img. */
  anexo(chamado: number, anexo: number) {
    return this.http.get(`${API}/${chamado}/anexos/${anexo}`, { responseType: 'blob' });
  }
}
