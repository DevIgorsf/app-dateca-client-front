import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AulaDoAluno } from '../domain/aula-ao-vivo';

const API = environment.ApiUrl + '/ao-vivo';

@Injectable({ providedIn: 'root' })
export class AulaAoVivoCliente {
  private readonly http = inject(HttpClient);

  /** Nulo sem aula nas turmas do aluno (204). */
  atual() {
    return this.http.get<AulaDoAluno | null>(API, { observe: 'response' }).pipe(map(r => r.body ?? null));
  }

  responder(aula: string, questao: string, alternativa: string) {
    return this.http.post<AulaDoAluno>(`${API}/${aula}/responder`, { questao, alternativa });
  }
}
