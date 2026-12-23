import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { ConviteDoGrupo, MeuGrupo } from '../domain/grupo';

const BASE = environment.ApiUrl + '/acessos/me/grupo';

@Injectable({ providedIn: 'root' })
export class GrupoCliente {
  private readonly http = inject(HttpClient);

  /** Nulo quando o aluno não tem grupo (204). */
  meu() {
    return this.http.get<MeuGrupo | null>(BASE);
  }

  convite(codigo: string) {
    return this.http.get<ConviteDoGrupo>(`${BASE}/convites/${encodeURIComponent(codigo)}`);
  }

  entrar(codigo: string) {
    return this.http.post<MeuGrupo>(`${BASE}/entrar`, { codigo });
  }

  sair() {
    return this.http.post<void>(`${BASE}/sair`, null);
  }

  remover(conta: number) {
    return this.http.delete<MeuGrupo>(`${BASE}/membros/${conta}`);
  }

  novoCodigo() {
    return this.http.post<MeuGrupo>(`${BASE}/codigo`, null);
  }
}
