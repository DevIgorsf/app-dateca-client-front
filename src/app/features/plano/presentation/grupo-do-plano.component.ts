import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GrupoFachada } from '../application/grupo.fachada';
import { IntegranteDoGrupo, codigoLegivel, linkDoGrupo, nomesDosPlanos } from '../domain/grupo';
import { ultimoDia } from '../domain/plano';

type Confirmacao = { tipo: 'sair' } | { tipo: 'remover'; integrante: IntegranteDoGrupo };

@Component({
  selector: 'app-grupo-do-plano',
  imports: [FormsModule],
  providers: [GrupoFachada],
  template: `
    <section aria-labelledby="titulo-grupo">
      <h2 id="titulo-grupo">Plano em grupo</h2>
      @if (fachada.carregando()) { <p role="status">Consultando o grupo…</p> }
      @if (fachada.erro()) { <p role="alert">{{ fachada.erro() }}</p> }
      @if (fachada.aviso()) { <p class="aviso" role="status">{{ fachada.aviso() }}</p> }

      @if (fachada.grupo(); as g) {
        @if (g.posicao === 'TITULAR') {
          @if (g.vigente) {
            <p>Você compartilha o plano {{ nomes(g.planos) }} com até {{ g.maximo - 1 }} colegas, até {{ ultimoDia(g.fim) }}.</p>
            @if (g.codigo) {
              <p>Código do grupo: <strong class="codigo">{{ legivel(g.codigo) }}</strong></p>
              <div class="acoes">
                <button type="button" (click)="copiar(g.codigo)" [disabled]="g.pessoas >= g.maximo">Copiar link do convite</button>
                <button type="button" class="secundario" (click)="novoCodigo()" [disabled]="fachada.ocupado()">Gerar novo código</button>
              </div>
              <small>Com um código novo, o anterior deixa de valer. Quem já entrou continua no grupo.</small>
            }
          } @else {
            <p>O seu plano em grupo não está valendo agora. Os colegas continuam no grupo, mas sem os benefícios.</p>
          }
        } @else {
          <p>Você está no grupo de {{ g.titular }}.
            @if (g.vigente) { O plano {{ nomes(g.planos) }} vale para você até {{ ultimoDia(g.fim) }}. }
            @else { O plano do grupo não está valendo agora. }
          </p>
        }

        <h3>{{ g.pessoas }} de {{ g.maximo }} pessoas</h3>
        <ul>
          @for (i of g.integrantes; track i.conta) {
            <li>
              <span>{{ i.nome }}</span>
              @if (i.titular) { <span class="selo">titular</span> }
              @if (g.posicao === 'TITULAR' && !i.titular) {
                <button type="button" class="link" (click)="confirmacao.set({ tipo: 'remover', integrante: i })"
                  [attr.aria-label]="'Remover ' + i.nome + ' do grupo'">Remover</button>
              }
            </li>
          }
        </ul>
        @if (g.posicao === 'MEMBRO') {
          <button type="button" class="secundario" (click)="confirmacao.set({ tipo: 'sair' })">Sair do grupo</button>
        }

        @if (confirmacao(); as c) {
          <div class="confirmar" role="group" aria-label="Confirmação">
            <p>{{ c.tipo === 'sair'
              ? 'Ao sair, o plano do grupo deixa de valer para você. Seu histórico e seus resultados continuam.'
              : 'Remover ' + c.integrante.nome + '? O plano do grupo deixa de valer para essa pessoa.' }}</p>
            <button type="button" (click)="confirmar(c)" [disabled]="fachada.ocupado()">
              {{ c.tipo === 'sair' ? 'Sair do grupo' : 'Remover' }}</button>
            <button type="button" class="secundario" (click)="confirmacao.set(null)">Cancelar</button>
          </div>
        }
      } @else if (!fachada.carregando()) {
        @if (fachada.convite(); as c) {
          <div class="convite">
            <p><strong>{{ c.titular }}</strong> convidou você para o grupo do plano {{ nomes(c.planos) }}.
              {{ c.pessoas }} de {{ c.maximo }} pessoas.</p>
            @if (!c.vigente) { <p>O plano deste grupo não está valendo agora.</p> }
            <button type="button" (click)="entrar(convite() ?? '')"
              [disabled]="fachada.ocupado() || !c.vigente || c.pessoas >= c.maximo">Entrar no grupo</button>
          </div>
        }
        <form (ngSubmit)="entrar(codigo)">
          <label for="codigo-grupo">Tem o código de um grupo?</label>
          <div class="acoes">
            <input id="codigo-grupo" name="codigo" [(ngModel)]="codigo" maxlength="12" autocomplete="off"
              autocapitalize="characters" placeholder="ABCD-EFGH">
            <button type="submit" [disabled]="fachada.ocupado() || !codigo.trim()">Entrar</button>
          </div>
        </form>
        <small>Um plano em grupo vale para até 5 pessoas. Quem recebe o plano compartilha o código com os colegas.</small>
      }
    </section>
  `,
  styles: `
    section { background:var(--app-surface); padding:1rem; border:1px solid var(--app-border); border-radius:var(--app-radius); margin:.75rem 0 }
    h2 { margin:0 0 .75rem; font-size:1.15rem }
    h3 { margin:1rem 0 .5rem; font-size:1rem }
    ul { list-style:none; margin:0; padding:0 }
    li { display:flex; align-items:center; gap:.5rem; padding:.45rem 0; border-top:1px solid var(--app-border) }
    li:first-child { border-top:0 }
    li > span:first-child { flex:1 }
    .selo { font-size:.75rem; padding:.1rem .45rem; border-radius:99px; background:var(--app-surface-2); color:var(--app-brand) }
    .codigo { font-family:ui-monospace, monospace; font-size:1.15rem; letter-spacing:.08em }
    .acoes { display:flex; flex-wrap:wrap; gap:.5rem; margin:.5rem 0 }
    label { display:block; margin-top:.5rem; font-weight:600 }
    input { background:var(--app-surface); color:inherit; flex:1; min-width:10rem; padding:.6rem .7rem; border:1px solid var(--app-border-strong); border-radius:var(--app-radius-sm); font:inherit; text-transform:uppercase }
    button { padding:.65rem .9rem; border-radius:var(--app-radius-sm); border:0; color:var(--app-brand-contrast); background:var(--app-brand); cursor:pointer; font:inherit }
    button:disabled { opacity:.55; cursor:default }
    .secundario { background:var(--app-surface-2); color:var(--app-brand) }
    .link { background:none; color:var(--app-danger); padding:.25rem .4rem }
    .convite, .confirmar { padding:.75rem; border-radius:var(--app-radius-sm); background:var(--app-brand-soft); margin:.75rem 0 }
    .confirmar button { margin-right:.5rem }
    small { display:block; opacity:.85; margin-top:.25rem }
    [role=alert] { color:var(--app-danger) }
    .aviso { color:var(--app-brand) }
  `,
})
export class GrupoDoPlanoComponent implements OnInit {
  readonly fachada = inject(GrupoFachada);
  private readonly router = inject(Router);
  /** Código do link de convite (?grupo=). */
  readonly convite = input<string | null>(null);
  /** Os benefícios do aluno mudaram: o plano precisa ser consultado de novo. */
  readonly mudou = output<void>();
  readonly confirmacao = signal<Confirmacao | null>(null);
  readonly ultimoDia = ultimoDia;
  readonly legivel = codigoLegivel;
  readonly nomes = nomesDosPlanos;
  codigo = '';

  ngOnInit() {
    void this.fachada.carregar(this.convite());
  }

  async entrar(codigo: string) {
    if (!(await this.fachada.entrar(codigo))) return;
    this.codigo = '';
    if (this.convite()) void this.router.navigate([], { queryParams: { grupo: null }, queryParamsHandling: 'merge', replaceUrl: true });
    this.mudou.emit();
  }

  async novoCodigo() {
    await this.fachada.novoCodigo();
  }

  async confirmar(c: Confirmacao) {
    const feito = c.tipo === 'sair' ? await this.fachada.sair() : await this.fachada.remover(c.integrante.conta, c.integrante.nome);
    if (!feito) return;
    this.confirmacao.set(null);
    if (c.tipo === 'sair') this.mudou.emit();
  }

  async copiar(codigo: string) {
    const link = linkDoGrupo(window.location.origin, codigo);
    try {
      await navigator.clipboard.writeText(link);
      this.fachada.informar('Link copiado. Envie aos colegas que vão entrar no grupo.');
    } catch {
      this.fachada.informar('', `Não foi possível copiar. Envie este link: ${link}`);
    }
  }
}
