import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PesquisaFachada } from '../application/pesquisa.fachada';
import { COMENTARIO_MAXIMO } from '../domain/plano';

@Component({
  selector: 'app-pesquisa-piloto',
  imports: [FormsModule],
  providers: [PesquisaFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pesquisa.visivel()) {
      <section aria-labelledby="titulo-pesquisa">
        <h2 id="titulo-pesquisa">Uma pergunta rápida</h2>
        <p>Você está no piloto há uma semana. Quanto pagaria por mês para continuar com o banco de questões?</p>
        <form (ngSubmit)="pesquisa.responder(faixa, comentario)">
          <fieldset [disabled]="pesquisa.enviando()">
            <legend class="visualmente-oculto">Quanto pagaria por mês</legend>
            @for (f of pesquisa.faixas(); track f.id) {
              <label class="opcao"><input type="radio" name="faixa" [value]="f.id" [(ngModel)]="faixa" /> {{ f.rotulo }}</label>
            }
            <label class="comentario">Comentário (opcional)
              <textarea name="comentario" rows="2" [(ngModel)]="comentario" [maxlength]="maximo"
                placeholder="O que faria você pagar mais, ou o que está faltando?"></textarea>
            </label>
            @if (pesquisa.erro()) { <p role="alert">{{ pesquisa.erro() }}</p> }
            <div class="acoes">
              <button type="button" class="secundario" (click)="pesquisa.adiar()">Responder depois</button>
              <button type="button" class="secundario" (click)="pesquisa.responder(null, comentario)">Prefiro não responder</button>
              <button type="submit" [disabled]="faixa === null">Enviar</button>
            </div>
          </fieldset>
        </form>
      </section>
    }
    @if (pesquisa.agradecimento()) { <p role="status" class="agradecimento">{{ pesquisa.agradecimento() }}</p> }
  `,
  styles: `
    section { margin:0 0 1.25rem; padding:1.1rem 1.25rem; border:1px solid var(--app-border); border-radius:var(--app-radius); background:var(--app-brand-soft) }
    h2 { font-size:1.1rem; margin:0 0 .4rem }
    p { margin:0 0 .75rem }
    fieldset { border:0; padding:0; margin:0 }
    .opcao { display:flex; gap:.5rem; align-items:center; padding:.3rem 0; cursor:pointer }
    .comentario { display:block; margin-top:.6rem }
    textarea { display:block; box-sizing:border-box; width:100%; margin-top:.3rem; padding:.5rem; border-radius:var(--app-radius-sm); border:1px solid var(--app-border-strong); font:inherit; background:transparent; color:inherit }
    .acoes { display:flex; flex-wrap:wrap; gap:.5rem; justify-content:flex-end; margin-top:.75rem }
    button { padding:.45rem .9rem; border-radius:var(--app-radius-sm); border:1px solid var(--app-brand); background:var(--app-brand); color:var(--app-brand-contrast); font:inherit; cursor:pointer }
    button.secundario { background:transparent; color:inherit; border-color:var(--app-border-strong) }
    button:disabled { opacity:.55; cursor:default }
    .agradecimento { margin:0 0 1rem }
    .visualmente-oculto { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap }
  `,
})
export class PesquisaPilotoComponent implements OnInit {
  readonly pesquisa = inject(PesquisaFachada);
  readonly maximo = COMENTARIO_MAXIMO;
  faixa: number | null = null;
  comentario = '';

  ngOnInit() {
    this.pesquisa.carregar();
  }
}
