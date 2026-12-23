import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { InscricaoDoNavegador, PreferenciaDeAviso } from '../domain/avisos';

const API = `${environment.ApiUrl}/notificacoes`;

@Injectable({ providedIn: 'root' })
export class AvisosCliente {
  private readonly http = inject(HttpClient);

  preferencias() {
    return this.http.get<PreferenciaDeAviso[]>(`${API}/preferencias`);
  }

  alterar(categoria: string, ligada: boolean) {
    return this.http.put<PreferenciaDeAviso[]>(`${API}/preferencias/${encodeURIComponent(categoria)}`, { ligada });
  }

  /** Nula quando o servidor não tem push configurado. */
  chave() {
    return this.http.get<{ chave: string | null }>(`${API}/push/chave`).pipe(map(r => r.chave));
  }

  inscrever(inscricao: InscricaoDoNavegador) {
    return this.http.post<void>(`${API}/push/inscricoes`, inscricao);
  }

  cancelar(endpoint: string) {
    return this.http.post<void>(`${API}/push/inscricoes/cancelar`, { endpoint });
  }
}
