import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

interface Decisao {
  id: number; relato: number; titulo: string; versao: number; numero: number; turma: string | null; tipo: string | null;
  comunicado: string; antes: number | null; depois: number | null; data: string;
}

@Component({
  selector: 'app-revisoes',
  standalone: true,
  imports: [DatePipe],
  template: `
    <h1>Histórico de correções</h1>
    <p>Acompanhe as decisões sobre seus relatos e as revisões de nota das provas que você entregou.</p>
    @if (erro()) {
      <p role="alert">Não foi possível carregar as correções.</p>
      <button (click)="carregar()">Tentar novamente</button>
    } @else if (decisoes(); as lista) {
      @for (d of lista; track d.id) {
        <article>
          <small>{{ d.data | date:'dd/MM/yyyy HH:mm' }} · Relato #{{ d.relato }} · Versão {{ d.versao }} · Questão {{ d.numero }}</small>
          <h2>{{ d.titulo }} @if (d.turma) { · {{ d.turma }} }</h2>
          @if (d.tipo) { <strong>{{ tipos[d.tipo] }}</strong> }
          <p>{{ d.comunicado }}</p>
          @if (d.antes !== null && d.antes !== undefined) {
            <div>Antes <b>{{ d.antes }} pontos</b> · Após a revisão <b>{{ d.depois }} pontos</b></div>
          }
        </article>
      } @empty { <p>Nenhuma correção publicada até o momento.</p> }
    } @else { <p role="status">Carregando correções…</p> }
  `,
  styles: `
    :host { display:block; box-sizing:border-box; margin:24px auto 48px; padding-inline:clamp(16px,4vw,40px); max-width:900px; color:var(--app-text); overflow-wrap:anywhere }
    h1 { font-size:1.6rem }
    h2 { font-size:1.16rem; margin:.5rem 0 }
    p { white-space:pre-wrap }
    article { background:var(--app-surface); padding:1.25rem; border:1px solid var(--app-border); border-radius:var(--app-radius); margin:1rem 0 }
    div { background:var(--app-surface-2); padding:.8rem; border-radius:6px }
    strong { color:var(--app-brand) }
  `,
})
export class RevisoesComponent {
  private http = inject(HttpClient);
  decisoes = signal<Decisao[] | null>(null);
  erro = signal(false);
  tipos: Record<string,string> = {
    ANULAR: 'Questão anulada', GABARITO: 'Gabarito corrigido', TEXTO: 'Enunciado corrigido para novas provas',
    FUTURA: 'Gabarito alterado para novas provas', DESCARTAR: 'Questão mantida',
  };

  constructor() { this.carregar(); }

  carregar() {
    this.erro.set(false);
    this.http.get<Decisao[]>(environment.ApiUrl + '/questao/editorial/minhas-revisoes').subscribe({
      next: lista => this.decisoes.set(lista),
      error: () => this.erro.set(true),
    });
  }
}
