import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { InstituicaoFachada } from '../application/instituicao.fachada';
import { PAPEIS, textoDoAcesso } from '../domain/instituicao';

/** Convites de instituição e a participação atual, no início. Some quando não há nenhum dos dois. */
@Component({
  selector: 'app-instituicao-da-conta',
  imports: [DatePipe],
  providers: [InstituicaoFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (instituicao.minha(); as m) {
      @if (m.participacao || m.convites.length || instituicao.aviso()) {
        <section aria-labelledby="titulo-instituicao">
          <h2 id="titulo-instituicao">Instituição</h2>
          @if (instituicao.aviso()) { <p role="status">{{ instituicao.aviso() }}</p> }
          @if (instituicao.erro()) { <p role="alert">{{ instituicao.erro() }}</p> }
          @if (m.participacao; as p) {
            <p>Você participa de <strong>{{ p.nome }}</strong> como {{ papeis[p.papel] }} desde {{ p.desde | date:'dd/MM/yyyy' }}.</p>
            @if (acesso(p); as texto) { <p>{{ texto }}</p> }
            @if (!saindo()) {
              <button type="button" class="secundario" [disabled]="instituicao.ocupado()" (click)="saindo.set(true)">Sair da instituição</button>
            } @else {
              <p>Ao sair, você libera a vaga. Para voltar, precisa de um novo convite.</p>
              <div class="acoes">
                <button type="button" class="secundario" (click)="saindo.set(false)">Continuar participando</button>
                <button type="button" class="perigo" [disabled]="instituicao.ocupado()" (click)="sair()">Sair</button>
              </div>
            }
          }
          @for (c of m.convites; track c.id) {
            <article>
              <p><strong>{{ c.instituicao }}</strong> convidou você para participar como {{ papeis[c.papel] }}.
                O convite vale até {{ c.expiraEm | date:'dd/MM/yyyy' }}.</p>
              @if (m.participacao) { <small>Para aceitar, saia antes da instituição atual.</small> }
              <div class="acoes">
                <button type="button" class="secundario" [disabled]="instituicao.ocupado()" (click)="instituicao.recusar(c.id)">Recusar</button>
                <button type="button" [disabled]="instituicao.ocupado() || !!m.participacao" (click)="instituicao.aceitar(c.id, c.instituicao)">Aceitar</button>
              </div>
            </article>
          }
        </section>
      }
    }
  `,
  styles: `
    section { margin:0 0 1.25rem; padding:1.1rem 1.25rem; border:1px solid var(--app-border); border-radius:var(--app-radius); background:var(--app-brand-soft); overflow-wrap:anywhere }
    h2 { font-size:1.1rem; margin:0 0 .4rem }
    p { margin:.3rem 0 }
    article { margin-top:.75rem; padding-top:.75rem; border-top:1px solid var(--app-border) }
    small { display:block; opacity:.85 }
    .acoes { display:flex; flex-wrap:wrap; gap:.5rem; margin-top:.5rem }
    button { padding:.5rem 1rem; border-radius:var(--app-radius-sm); border:1px solid var(--app-brand); background:var(--app-brand); color:var(--app-brand-contrast); font:inherit; cursor:pointer }
    button.secundario { background:transparent; color:inherit }
    button.perigo { border-color:var(--app-danger); background:var(--app-danger) }
    button:disabled { opacity:.55; cursor:default }
  `,
})
export class InstituicaoDaContaComponent {
  readonly instituicao = inject(InstituicaoFachada);
  readonly papeis = PAPEIS;
  readonly acesso = textoDoAcesso;
  readonly saindo = signal(false);

  constructor() {
    this.instituicao.carregar();
  }

  sair() {
    this.instituicao.sair(() => this.saindo.set(false));
  }
}
