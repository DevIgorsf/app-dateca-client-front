import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from 'src/environments/environment';
import { PainelTurmas } from '../domain/turma';

const API = environment.ApiUrl + '/turmas';

@Injectable({ providedIn: 'root' })
export class TurmasCliente {
  private readonly http = inject(HttpClient);

  painel() {
    return this.http.get<PainelTurmas>(API + '/minhas');
  }

  entrar(codigo: string) {
    return this.http.post<unknown>(API + '/entrar', { codigo });
  }

  sair(turmaId: string) {
    return this.http.delete<unknown>(API + '/' + turmaId + '/matricula');
  }
}
