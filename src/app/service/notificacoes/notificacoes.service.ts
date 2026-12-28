import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Notificacao } from 'src/app/interfaces/notificacao';

const API = `${environment.ApiUrl}/notificacoes`;

/** Notificações do aluno logado. (O NotificationService do app é outro: mostra os avisos em snackbar.) */
@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private readonly http = inject(HttpClient);

  listar(limite: number): Observable<Notificacao[]> {
    return this.http.get<Notificacao[]>(API, { params: { limite } });
  }

  contarNaoLidas(): Observable<number> {
    return this.http.get<{ naoLidas: number }>(`${API}/nao-lidas/contagem`).pipe(map(r => r.naoLidas));
  }

  marcarLida(id: number): Observable<void> {
    return this.http.post<void>(`${API}/${id}/lida`, null);
  }

  marcarTodasLidas(): Observable<void> {
    return this.http.post<void>(`${API}/lidas`, null);
  }
}
