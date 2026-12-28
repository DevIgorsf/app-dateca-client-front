import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe } from '@angular/common';
import { catchError, EMPTY, Subject, switchMap } from 'rxjs';
import { FiltroSimulado, OpcaoSimulado, OpcoesSimulado, SimuladoResumo } from 'src/app/interfaces/simulado';
import { SimuladoService } from 'src/app/service/simulado/simulado.service';
import { CampoComBuscaComponent } from 'src/app/shared/components/campo-com-busca/campo-com-busca.component';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';

const QUANTIDADES = [5, 10, 20, 30, 50, 100];
const DURACOES: Array<number | null> = [null, 10, 20, 30, 60, 120, 180, 240, 300];
const SEM_FILTRO: FiltroSimulado = {
  disciplina: null, especialidade: null, assunto: null, banca: null, ano: null, situacao: null,
};

type Campo = 'disciplina' | 'especialidade' | 'assunto' | 'banca' | 'ano';
type Lista = 'disciplinas' | 'especialidades' | 'assuntos' | 'bancas' | 'anos';

/** Monta um simulado de treino e lista os anteriores. */
@Component({
  selector: 'app-simulados',
  imports: [CampoComBuscaComponent, FormsModule, RouterLink, MatButtonModule, MatIconModule, DatePipe, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulados.component.html',
  styleUrl: './simulados.component.scss',
})
export class SimuladosComponent {
  private readonly service = inject(SimuladoService);
  private readonly router = inject(Router);

  /** Só o que o recorte alcança. A última opção leva todas. */
  readonly quantidades = computed(() => {
    const disponiveis = this.opcoes()?.questoesDisponiveis ?? 0;
    if (!disponiveis) return QUANTIDADES;
    const maior = Math.min(disponiveis, QUANTIDADES[QUANTIDADES.length - 1]);
    return [...QUANTIDADES.filter(q => q < maior), maior];
  });
  readonly duracoes = DURACOES;
  readonly opcoes = signal<OpcoesSimulado | null>(null);
  readonly historico = signal<SimuladoResumo[] | null>(null);
  readonly criando = signal(false);
  readonly erro = signal('');

  readonly campos: { campo: Campo; lista: Lista; rotulo: string; todas: string }[] = [
    { campo: 'disciplina', lista: 'disciplinas', rotulo: 'Área', todas: 'Todas' },
    { campo: 'especialidade', lista: 'especialidades', rotulo: 'Especialidade', todas: 'Todas' },
    { campo: 'assunto', lista: 'assuntos', rotulo: 'Assunto', todas: 'Todos' },
    { campo: 'banca', lista: 'bancas', rotulo: 'Banca', todas: 'Todas' },
    { campo: 'ano', lista: 'anos', rotulo: 'Ano', todas: 'Todos' },
  ];

  /** Listas maiores que isto ganham busca interna. */
  readonly buscaAPartirDe = 8;
  filtro: FiltroSimulado = { ...SEM_FILTRO };
  quantidade = 10;
  duracaoMinutos: number | null = 20;
  /** O que o aluno pediu, para voltar a valer quando o recorte tiver questões bastantes. */
  private quantidadePedida = 10;
  private escolheuDuracao = false;

  /** Só a consulta mais recente vale: trocar de filtro cancela a anterior. */
  private readonly consulta = new Subject<void>();
  readonly consultando = signal(false);

  constructor() {
    this.consulta.pipe(
      switchMap(() => this.service.opcoes(this.filtro).pipe(catchError(() => {
        this.consultando.set(false);
        this.erro.set('Não foi possível carregar as questões disponíveis.');
        return EMPTY;
      }))),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe(opcoes => {
      this.consultando.set(false);
      this.opcoes.set(opcoes);
      this.ajustarQuantidade();
    });
    this.carregarOpcoes();
    this.service.listar().subscribe({
      next: lista => this.historico.set(lista),
      error: () => this.historico.set([]),
    });
  }

  /** Trocar a área desfaz a especialidade e o assunto. Trocar a especialidade desfaz o assunto. */
  filtrar(campo: Campo | 'situacao'): void {
    if (campo === 'disciplina') this.filtro.especialidade = null;
    if (campo === 'disciplina' || campo === 'especialidade') this.filtro.assunto = null;
    this.erro.set('');
    this.carregarOpcoes();
  }

  escolher(campo: Campo | 'situacao', valor: string | null): void {
    this.filtro = { ...this.filtro, [campo]: valor };
    this.filtrar(campo);
  }

  /** Filtros em uso, para remover um a um. */
  ativos(): { campo: Campo | 'situacao'; rotulo: string; valor: string }[] {
    const { situacao } = this.filtro;
    return [
      ...this.campos.flatMap(c => {
        const valor = this.filtro[c.campo];
        return valor ? [{ campo: c.campo, rotulo: c.rotulo, valor }] : [];
      }),
      ...(situacao ? [{ campo: 'situacao' as const, rotulo: 'Situação', valor: situacao === 'ERRADAS' ? 'Erradas' : 'Não respondidas' }] : []),
    ];
  }

  get filtrado(): boolean {
    return Object.values(this.filtro).some(Boolean);
  }

  limpar(): void {
    this.filtro = { ...SEM_FILTRO };
    this.erro.set('');
    this.carregarOpcoes();
  }

  /** Mantém na lista a escolha atual mesmo quando os outros filtros a deixaram sem questões. */
  opcoesDe(opcoes: OpcoesSimulado, lista: Lista, escolhida: string | null): OpcaoSimulado[] {
    const itens = opcoes[lista];
    return !escolhida || itens.some(i => i.nome === escolhida) ? itens : [{ nome: escolhida, questoes: 0 }, ...itens];
  }

  quantas(opcoes: OpcoesSimulado, situacao: string): number {
    return opcoes.situacoes.find(s => s.nome === situacao)?.questoes ?? 0;
  }

  criar(): void {
    if (this.criando()) return;
    this.criando.set(true);
    this.erro.set('');
    this.service.criar({
      ...this.filtro, quantidade: this.quantidade, duracaoMinutos: this.duracaoMinutos,
    }).subscribe({
      next: simulado => this.router.navigate(['/client/simulados', simulado.id]),
      error: err => {
        this.criando.set(false);
        this.erro.set(err.status === 409 ? err.error?.message ?? 'Não há questões disponíveis com esses filtros.'
          : 'Não foi possível montar o simulado. Tente novamente.');
      },
    });
  }

  mudarQuantidade(quantidade: number): void {
    this.quantidadePedida = quantidade;
    this.ajustarQuantidade();
  }

  mudarDuracao(minutos: number | null): void {
    this.duracaoMinutos = minutos;
    this.escolheuDuracao = true;
  }

  /** Enquanto o aluno não escolher o tempo, são cerca de 2 minutos por questão. */
  private ajustarQuantidade(): void {
    const opcoes = this.quantidades();
    this.quantidade = [...opcoes].reverse().find(q => q <= this.quantidadePedida) ?? opcoes[0];
    if (!this.escolheuDuracao) {
      this.duracaoMinutos = DURACOES.find(d => d !== null && d >= 2 * this.quantidade) ?? null;
    }
  }

  tentarDeNovo(): void {
    this.erro.set('');
    this.carregarOpcoes();
  }

  duracaoLabel(minutos: number | null): string {
    return minutos === null ? 'Sem limite' : `${minutos} min`;
  }

  private carregarOpcoes(): void {
    this.consultando.set(true);
    this.consulta.next();
  }
}
