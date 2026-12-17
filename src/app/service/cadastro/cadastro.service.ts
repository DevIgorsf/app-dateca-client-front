import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

const API = environment.ApiUrl;

@Injectable({
  providedIn: 'root'
})
export class CadastroService {
  private readonly http = inject(HttpClient);

  cadastrar(alunoForm: Record<string, string>): Observable<void> {
    return this.http.post<void>(`${API}/aluno/cadastrar`, alunoForm);
  }
}
