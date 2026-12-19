import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

interface Turma { id: string; nome: string; periodo: string; disciplina: string; ativa: boolean }
const situacoes = {
  CONVOCADO: 'Convocado', INICIADO: 'Em andamento', ENTREGUE: 'Entregue',
  AUTOMATICO: 'Entrega automática', DISPENSADO: 'Dispensado', AUSENTE: 'Ausente',
};
interface Prova {
  provaId: string; turma: string; titulo: string; situacao: keyof typeof situacoes;
  status: string; abertura: string | null; encerramento: string | null;
  minutos: number | null; gabaritoAoFinal: boolean;
}
interface Painel { turmas: Turma[]; provas: Prova[] }

@Component({
  selector: 'app-turmas',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  templateUrl: './turmas.component.html',
  styleUrl: './turmas.component.scss',
})
export class TurmasComponent {
  private http = inject(HttpClient);
  private api = environment.ApiUrl + '/turmas';
  readonly painel = signal<Painel | null>(null);
  readonly ocupado = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');
  readonly situacoes = situacoes;
  codigo = '';
  saida?: Turma;

  constructor() { void this.atualizar(); }

  entrar() {
    const codigo = this.codigo.trim();
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(codigo)) {
      this.aviso.set('');
      this.erro.set('Confira se você copiou o código completo do convite.');
      return;
    }
    void this.atualizar(this.http.post(this.api + '/entrar', { codigo }), 'Matrícula confirmada.');
  }

  sair() {
    if (this.saida) void this.atualizar(this.http.delete(this.api + '/' + this.saida.id + '/matricula'), 'Você saiu da turma.');
  }

  async atualizar(acao?: Observable<unknown>, mensagem = '') {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.erro.set('');
    this.aviso.set('');
    try {
      if (acao) {
        await firstValueFrom(acao);
        this.aviso.set(mensagem);
        this.codigo = '';
        this.painel.set(null);
      }
      this.painel.set(await firstValueFrom(this.http.get<Painel>(this.api + '/minhas')));
    } catch (e) {
      const detalhe = (e as {error?: {message?: string; mensagem?: string}}).error;
      this.erro.set(detalhe?.mensagem || detalhe?.message || 'Não foi possível atualizar as turmas. Tente novamente.');
    } finally {
      this.ocupado.set(false);
    }
  }
}
