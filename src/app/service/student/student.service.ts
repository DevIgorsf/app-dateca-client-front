import { RankingResponse } from 'src/app/shared/utils/ranking.util';
import { Student } from 'src/app/interfaces/student';
import { Observable, tap, share } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { environment } from 'src/environments/environment';

const API = environment.ApiUrl;

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  private readonly http = inject(HttpClient);

  rankingStudent(): Observable<RankingResponse[]> {
    return this.http.get<RankingResponse[]>(`${API}/aluno/ranking`);
  }

  getRanking(): Observable<RankingResponse[]> {
    return this.http.get<RankingResponse[]>(`${API}/aluno/ranking-geral`);
  }

  readonly nome = signal('');
  private readonly perfil$ = this.http.get<Student>(`${API}/aluno/perfil`).pipe(
    tap(aluno => this.nome.set(aluno?.name ?? '')),
    share()
  );

  getStudent(): Observable<Student> {
    return this.perfil$;
  }

  updateStudent(value: Pick<Student, 'registrationNumber' | 'name' | 'phone' | 'email'>) {
    return this.http.put<Omit<Student, 'id'>>(`${API}/aluno/perfil`, value).pipe(
      tap(aluno => this.nome.set(aluno.name))
    );
  }

  /** Entrar ou sair dos rankings. Quem sai continua vendo a própria posição. */
  aparecerNoRanking(aparecer: boolean) {
    return this.http.put<void>(`${API}/aluno/ranking`, { aparecer });
  }

  updatePassword(senhaAtual: string, novaSenha: string) {
    // A API identifica a conta pelo usuário autenticado.
    return this.http.post<void>(`${API}/professor/updatePassword`, { senhaAtual, novaSenha });
  }
}
