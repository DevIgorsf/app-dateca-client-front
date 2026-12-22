import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { InstituicaoFachada } from '../application/instituicao.fachada';
import { EMAIL_DO_CONVITE, ESTADOS, PAPEIS } from '../domain/instituicao';

/** Página do link do e-mail de convite para aluno. O token sai da barra de endereço e não é guardado. */
@Component({
  selector: 'app-convite',
  imports: [DatePipe, RouterLink],
  providers: [InstituicaoFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main>
      <section aria-labelledby="titulo-convite">
        @if (instituicao.aberto(); as c) {
          @if (c.estado !== 'PENDENTE') {
            <h1 id="titulo-convite">Convite {{ estados[c.estado] }}</h1>
            <p>Este convite de {{ c.instituicao }} não está mais disponível.
              @if (c.estado === 'VENCIDO') { Peça um novo à gestão da instituição. }</p>
            <a routerLink="/login">Ir para o login</a>
          } @else if (c.papel !== 'ALUNO') {
            <h1 id="titulo-convite">Convite para {{ papeis[c.papel] }}</h1>
            <p>Abra o link do e-mail no painel do professor para aceitar o convite de {{ c.instituicao }}.</p>
          } @else {
            <h1 id="titulo-convite">Convite de {{ c.instituicao }}</h1>
            <p>Para estudar como aluno da instituição. O convite vale até {{ c.expiraEm | date:'dd/MM/yyyy' }}.</p>
            <p>Use uma conta com o e-mail <strong>{{ c.email }}</strong>. Depois de entrar, aceite o convite no início.</p>
            <div class="acoes">
              <a class="botao" routerLink="/login">Já tenho conta: entrar</a>
              <button type="button" class="secundario" (click)="criarConta(c.email)">Criar conta</button>
            </div>
          }
        } @else if (!token && !instituicao.erro()) {
          <h1 id="titulo-convite">Convite</h1>
          <p>Abra o link completo recebido por e-mail.</p>
        }
        @if (instituicao.erro()) { <p role="alert">{{ instituicao.erro() }}</p> }
      </section>
    </main>
  `,
  styles: `
    main { min-height:100vh; display:grid; place-items:center; padding:1rem }
    section { width:min(32rem,100%); padding:1.5rem; border:1px solid #8999b544; border-radius:16px; overflow-wrap:anywhere }
    h1 { font-size:1.35rem; margin:0 0 .6rem }
    .acoes { display:flex; flex-wrap:wrap; gap:.6rem; margin-top:1rem }
    .botao, button { display:inline-block; padding:.6rem 1.1rem; border-radius:10px; border:1px solid #498ef8; background:#498ef8; color:#fff;
      font:inherit; text-decoration:none; cursor:pointer }
    button.secundario { background:transparent; color:inherit }
  `,
})
export class ConviteComponent {
  readonly instituicao = inject(InstituicaoFachada);
  private readonly router = inject(Router);
  readonly papeis = PAPEIS;
  readonly estados = ESTADOS;
  readonly token = new URLSearchParams(location.hash.slice(1)).get('token');

  constructor() {
    if (!this.token) return;
    history.replaceState(history.state, '', location.pathname);
    this.instituicao.abrir(this.token);
  }

  criarConta(email: string) {
    sessionStorage.setItem(EMAIL_DO_CONVITE, email);
    void this.router.navigate(['/cadastro']);
  }
}
