import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TurmasFachada } from '../application/turmas.fachada';
import { SITUACOES, Turma, acaoDaProva } from '../domain/turma';

@Component({
  selector: 'app-turmas',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  providers: [TurmasFachada],
  templateUrl: './turmas.component.html',
  styleUrl: './turmas.component.scss',
})
export class TurmasComponent {
  private readonly turmas = inject(TurmasFachada);
  readonly painel = this.turmas.painel;
  readonly ocupado = this.turmas.ocupado;
  readonly erro = this.turmas.erro;
  readonly aviso = this.turmas.aviso;
  readonly situacoes = SITUACOES;
  readonly acaoDaProva = acaoDaProva;
  codigo = '';
  saida?: Turma;

  constructor() { this.atualizar(); }

  atualizar() {
    void this.turmas.atualizar();
  }

  async entrar() {
    if (await this.turmas.entrar(this.codigo)) this.codigo = '';
  }

  async sair() {
    if (this.saida && await this.turmas.sair(this.saida.id)) this.codigo = '';
  }
}
