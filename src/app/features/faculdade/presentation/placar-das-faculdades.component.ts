import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlacarDasFaculdadesFachada } from '../application/placar-das-faculdades.fachada';
import { LinhaDoPlacarDeFaculdades, PeriodoDoPlacar } from '../domain/faculdade';

const NUMERO = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Aba do ranking: faculdade contra faculdade na semana ou no mês, pelos pontos por aluno. */
@Component({
  selector: 'app-placar-das-faculdades',
  imports: [RouterLink],
  providers: [PlacarDasFaculdadesFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="periodos" role="group" aria-label="Período do placar">
      @for (p of periodos; track p.valor) {
        <button type="button" [class.ativo]="fachada.periodo() === p.valor" [attr.aria-pressed]="fachada.periodo() === p.valor"
          [disabled]="fachada.carregando()" (click)="trocar(p.valor)">{{ p.rotulo }}</button>
      }
    </div>
    @if (fachada.placar(); as placar) {
      <p class="explica">
        Pontos por aluno de {{ dia(placar.inicio) }} a {{ dia(placar.fim) }}, como no ranking do mês, divididos por quem
        escolheu a faculdade. {{ placar.periodo === 'MES' ? 'Recomeça todo dia 1.' : 'Zera toda segunda-feira.' }}
        Entram as faculdades com pelo menos {{ placar.minimo }} alunos.
      </p>
      <div class="sua" role="status">
        @if (placar.sua; as sua) {
          @if (!sua.aprovada) {
            Sua sugestão <strong>{{ sua.nome }}</strong> está em análise. Ela entra no placar quando a equipe do DATECA aprovar.
          } @else if (sua.linha; as l) {
            <strong>{{ sua.nome }}</strong> está em {{ l.posicao }}º lugar, com {{ numero(l.pontosPorAluno) }} pontos por aluno.
          } @else {
            <strong>{{ sua.nome }}</strong> entra no placar com {{ placar.minimo }} alunos.
            {{ sua.faltam === 1 ? 'Falta 1 colega' : 'Faltam ' + sua.faltam + ' colegas' }}: chame a turma para informar a faculdade no perfil.
          }
        } @else {
          Informe sua faculdade em <a routerLink="/client/perfil">Meu perfil</a> para seus pontos somarem para ela.
        }
      </div>
      @if (placar.linhas.length) {
        <ol class="linhas" aria-label="Placar das faculdades">
          @for (l of placar.linhas; track l.faculdade) {
            <li [class.sua]="l.sua">
              <span class="posicao">{{ l.posicao }}º</span>
              <span class="nome"><strong>{{ l.nome }}</strong><small>{{ detalhe(l) }}</small></span>
              <span class="pontos"><strong>{{ numero(l.pontosPorAluno) }}</strong><small>pontos por aluno</small></span>
            </li>
          }
        </ol>
      } @else {
        <p class="vazio">Nenhuma faculdade tem {{ placar.minimo }} alunos ainda. Chame os colegas para disputar.</p>
      }
    } @else if (fachada.falhou()) {
      <p role="alert">Não foi possível carregar o placar das faculdades.</p>
    } @else {
      <p role="status">Carregando o placar…</p>
    }
  `,
  styles: `
    :host { display:block }
    .periodos { display:inline-flex; gap:.25rem; padding:.25rem; border-radius:999px; background:var(--app-surface-2); margin-bottom:.75rem }
    .periodos button { border:0; background:none; padding:.35rem 1rem; border-radius:999px; font:inherit; cursor:pointer; color:inherit }
    .periodos button.ativo { background:var(--app-brand); color:var(--app-brand-contrast) }
    .explica { opacity:.8; margin:.25rem 0 .75rem; font-size:.9rem }
    .sua { padding:.75rem 1rem; border-radius:var(--app-radius); border:1px solid var(--app-border); background:var(--app-brand-soft); margin-bottom:1rem }
    .linhas { list-style:none; margin:0; padding:0; display:grid; gap:.5rem }
    li { display:grid; grid-template-columns:2.5rem 1fr auto; align-items:center; gap:.75rem; padding:.6rem .9rem;
      border:1px solid var(--app-border-strong); border-radius:var(--app-radius) }
    li.sua { border-color:var(--app-brand); background:var(--app-brand-soft) }
    .posicao { font-weight:700; font-size:1.1rem }
    .nome, .pontos { display:flex; flex-direction:column; min-width:0; overflow-wrap:anywhere }
    .pontos { text-align:right }
    small { opacity:.75; font-size:.8rem }
    .vazio { opacity:.8 }
  `,
})
export class PlacarDasFaculdadesComponent {
  readonly fachada = inject(PlacarDasFaculdadesFachada);
  readonly periodos: { valor: PeriodoDoPlacar; rotulo: string }[] = [
    { valor: 'SEMANA', rotulo: 'Semana' },
    { valor: 'MES', rotulo: 'Mês' },
  ];

  constructor() {
    this.fachada.carregar();
  }

  trocar(periodo: PeriodoDoPlacar) {
    if (periodo !== this.fachada.periodo() || !this.fachada.placar()) this.fachada.carregar(periodo);
  }

  numero(valor: number) {
    return NUMERO.format(valor);
  }

  /** "2026-12-14" → "14/12". */
  dia(valor: string) {
    const [, mes, d] = valor.split('-');
    return `${d}/${mes}`;
  }

  detalhe(l: LinhaDoPlacarDeFaculdades) {
    const partes = [l.sigla, l.uf].filter(Boolean).join(' · ');
    const alunos = `${l.ativos} de ${l.alunos} alunos pontuaram`;
    return partes ? `${partes} · ${alunos}` : alunos;
  }
}
