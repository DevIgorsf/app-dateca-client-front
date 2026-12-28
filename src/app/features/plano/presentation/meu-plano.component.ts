import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanoFachada } from '../application/plano.fachada';
import { limite, uso, vigentes } from '../domain/plano';
import { GrupoDoPlanoComponent } from './grupo-do-plano.component';

@Component({
  selector: 'app-meu-plano',
  imports: [DatePipe, GrupoDoPlanoComponent],
  providers: [PlanoFachada],
  template: `
    <h1>Meu plano</h1>
    <p>O que você pode usar e quanto já usou no período.</p>
    @if (fachada.carregando()) { <p role="status">Consultando…</p> }
    @if (fachada.semPlano()) {
      <p role="status">Sua conta fica fora do catálogo de planos e usa todos os recursos sem limite.</p>
    }
    @if (fachada.erro()) {
      <p role="alert">{{ fachada.erro() }}</p>
      <button (click)="fachada.carregar()">Tentar de novo</button>
    }
    @if (fachada.plano(); as p) {
      <section>
        <h2>Planos que valem agora</h2>
        <ul>@for (v of vigentes(p); track v) { <li>{{ v }}</li> }</ul>
        <h2>Banco de questões</h2>
        <p>{{ p.segmentos.length ? p.segmentos.map(nome).join(', ') : 'Nenhum segmento incluído no seu plano.' }}</p>
      </section>
      @if (p.publico === 'ALUNO') { <app-grupo-do-plano [convite]="convite" (mudou)="fachada.carregar()" /> }
      <h2>Uso no período</h2>
      @for (r of p.recursos; track r.recurso) {
        <article [class.excedido]="r.excedido">
          <div class="linha"><strong>{{ r.rotulo }}</strong><span>{{ r.consumo }} · {{ limite(r) }}</span></div>
          @if (uso(r); as fracao) {
            <div class="barra" role="progressbar" [attr.aria-valuenow]="fracao" aria-valuemin="0" aria-valuemax="100"
              [attr.aria-label]="r.rotulo"><span [style.width.%]="fracao"></span></div>
          }
          @if (r.renovaEm) { <small>Renova em {{ r.renovaEm | date:'dd/MM/yyyy':'America/Sao_Paulo' }}</small> }
          @if (r.excedido && p.observacao) { <small>Você passou do limite, mas por enquanto nada é bloqueado.</small> }
        </article>
      }
      <p class="nota">Provas recebidas, resultados e histórico continuam disponíveis em qualquer plano.</p>
    }
  `,
  styles: `
    :host { display:block; box-sizing:border-box; margin:24px auto 48px; padding-inline:clamp(16px,4vw,40px); max-width:760px; color:var(--app-text); overflow-wrap:anywhere }
    h1 { font-size:1.6rem }
    h2 { margin:1.5rem 0 .75rem; font-size:1.15rem }
    section, article { background:var(--app-surface); padding:1rem; border:1px solid var(--app-border); border-radius:var(--app-radius); margin:.75rem 0 }
    section h2:first-child { margin-top:0 }
    ul { margin:0; padding-left:1.2rem }
    .linha { display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap }
    .linha span { color:var(--app-brand) }
    .barra { height:8px; border-radius:99px; background:var(--app-surface-2); margin:.6rem 0 .3rem; overflow:hidden }
    .barra span { display:block; height:100%; background:var(--app-brand) }
    .excedido .barra span { background:var(--app-danger) }
    small { display:block; opacity:.85; margin-top:.25rem }
    [role=alert] { color:var(--app-danger) }
    button { padding:.65rem .9rem; border-radius:var(--app-radius-sm); border:0; color:var(--app-brand-contrast); background:var(--app-brand); cursor:pointer; font:inherit }
    .nota { opacity:.85 }
  `,
})
export class MeuPlanoComponent {
  readonly fachada = inject(PlanoFachada);
  readonly limite = limite;
  readonly uso = uso;
  readonly vigentes = vigentes;
  readonly nome = (s: { nome: string }) => s.nome;
  readonly convite = inject(ActivatedRoute).snapshot.queryParamMap.get('grupo');

  constructor() {
    this.fachada.carregar();
  }
}
