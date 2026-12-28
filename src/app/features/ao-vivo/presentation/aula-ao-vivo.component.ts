import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AulaAoVivoFachada } from '../application/aula-ao-vivo.fachada';
import { FiguraComponent } from 'src/app/shared/components/figura/figura.component';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';

/** O aluno acompanha a aula ao vivo: responde a questão projetada e vê o resultado e o placar quando o professor mostra. */
@Component({
  selector: 'app-aula-ao-vivo',
  imports: [FiguraComponent, TextoCorridoPipe, RouterLink],
  providers: [AulaAoVivoFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="aula">
      <a class="voltar" routerLink="/client/dashboard">← Início</a>
      @if (!fachada.carregado()) {
        <p role="status">Procurando a aula…</p>
      } @else if (fachada.aula(); as a) {
        <header>
          <h1>{{ a.titulo }}</h1>
          <small>{{ a.turma }}{{ a.fase !== 'ENCERRADA' ? ' · questão ' + a.numero + ' de ' + a.total : '' }} · {{ a.meusPontos }} pts</small>
        </header>
        @if (fachada.erro()) { <p role="alert">{{ fachada.erro() }}</p> }

        @if (a.questao; as q) {
          @for (imagem of q.imagens; track $index) { <app-figura [src]="imagem" alt="imagem da questão" /> }
          <p class="enunciado">{{ q.enunciado | textoCorrido }}</p>
          <div class="alternativas" role="group" aria-label="Alternativas">
            @for (alt of q.alternativas; track alt.letra) {
              <button type="button" [disabled]="a.fase !== 'PERGUNTA' || !!a.minhaResposta || fachada.enviando()"
                [class.minha]="a.minhaResposta === alt.letra" [class.certa]="a.gabarito === alt.letra"
                [attr.aria-pressed]="a.minhaResposta === alt.letra" (click)="fachada.responder(alt.letra)">
                <span class="letra">{{ alt.letra }}</span>
                <span>{{ alt.texto | textoCorrido }}
                  @for (imagem of alt.imagens; track $index) { <img [src]="imagem" [alt]="'Figura da alternativa ' + alt.letra" /> }
                </span>
              </button>
            }
          </div>
        }

        @if (a.fase === 'PERGUNTA') {
          <p role="status" class="estado">
            {{ a.minhaResposta ? 'Resposta enviada. Aguarde o professor mostrar o resultado.' : 'Toque na alternativa. Quanto mais rápido o acerto, mais pontos.' }}
          </p>
        } @else {
          @if (a.fase === 'RESULTADO') {
            <p role="status" class="estado" [class.acertou]="a.acertou" [class.errou]="!a.acertou">
              {{ a.acertou ? 'Você acertou!' : a.minhaResposta ? 'Não foi dessa vez. A certa é ' + a.gabarito + '.' : 'Você não respondeu. A certa é ' + a.gabarito + '.' }}
            </p>
          } @else {
            <h2>Placar final</h2>
            <p role="status">A aula terminou. Se você respondeu, sua entrega já está na prova e os erros vão para o caderno.</p>
          }
          @if (a.minhaPosicao) { <p class="posicao">Você está em {{ a.minhaPosicao }}º lugar</p> }
          <ol class="placar" aria-label="Placar">
            @for (c of a.placar; track c.posicao) {
              <li [class.voce]="c.voce"><span>{{ c.posicao }}º</span><span>{{ c.voce ? 'Você' : c.nome }}</span><strong>{{ c.pontos }}</strong></li>
            }
          </ol>
        }
      } @else {
        <h1>Aula ao vivo</h1>
        <p>Nenhuma aula ao vivo nas suas turmas agora. Quando o professor começar, ela aparece aqui e no início.</p>
      }
    </div>
  `,
  styles: `
    .aula { max-width:720px; margin:0 auto; padding:clamp(1rem,4vw,2rem); overflow-wrap:anywhere }
    .voltar { display:inline-block; margin-bottom:1rem; color:inherit }
    h1 { font-size:1.4rem; margin:0 }
    header small { display:block; opacity:.8; margin:.25rem 0 1rem }
    .enunciado { white-space:pre-line; max-width:var(--app-leitura-largura); font-size:var(--app-leitura-tamanho); line-height:var(--app-leitura-linha) }
    img { display:block; max-width:100%; margin:.5rem 0 }
    .alternativas { display:grid; gap:.6rem; margin:1rem 0 }
    .alternativas button { display:flex; gap:.75rem; align-items:flex-start; text-align:left; padding:.9rem 1rem; min-height:56px;
      border:2px solid var(--app-border-strong); border-radius:var(--app-radius); background:transparent; color:inherit; font:inherit; cursor:pointer }
    .alternativas button:disabled { cursor:default }
    .alternativas button.minha { border-color:var(--app-brand); background:var(--app-brand-soft) }
    .alternativas button.certa { border-color:var(--app-success); background:var(--app-success-soft) }
    .letra { font-weight:700 }
    .estado { font-weight:600 }
    .estado.acertou { color:var(--app-success) }
    .estado.errou { color:var(--app-danger) }
    .posicao { font-weight:700 }
    .placar { list-style:none; padding:0; display:grid; gap:.35rem }
    .placar li { display:grid; grid-template-columns:3rem minmax(0,1fr) auto; gap:.75rem; padding:.55rem .8rem; border-radius:var(--app-radius-sm); background:var(--app-brand-soft) }
    .placar li.voce { background:var(--app-brand-soft); font-weight:700 }
  `,
})
export class AulaAoVivoComponent {
  readonly fachada = inject(AulaAoVivoFachada);

  constructor() {
    this.fachada.acompanhar();
  }
}
