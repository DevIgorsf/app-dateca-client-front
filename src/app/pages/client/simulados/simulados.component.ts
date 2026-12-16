import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe } from '@angular/common';
import { OpcoesSimulado, SimuladoResumo } from 'src/app/interfaces/simulado';
import { SimuladoService } from 'src/app/service/simulado/simulado.service';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';

const QUANTIDADES = [5, 10, 20, 30];
const DURACOES: Array<number | null> = [null, 10, 20, 30, 60];

/** Monta um simulado de treino e lista os anteriores. */
@Component({
  selector: 'app-simulados',
  imports: [FormsModule, RouterLink, MatButtonModule, MatIconModule, DatePipe, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulados.component.html',
  styleUrl: './simulados.component.scss',
})
export class SimuladosComponent {
  private readonly service = inject(SimuladoService);
  private readonly router = inject(Router);

  readonly quantidades = QUANTIDADES;
  readonly duracoes = DURACOES;
  readonly opcoes = signal<OpcoesSimulado | null>(null);
  readonly historico = signal<SimuladoResumo[] | null>(null);
  readonly criando = signal(false);
  readonly erro = signal('');

  disciplina: string | null = null;
  topico: string | null = null;
  quantidade = 10;
  duracaoMinutos: number | null = 20;

  constructor() {
    this.carregarOpcoes();
    this.service.listar().subscribe({
      next: lista => this.historico.set(lista),
      error: () => this.historico.set([]),
    });
  }

  trocarDisciplina(): void {
    this.topico = null;
    this.carregarOpcoes();
  }

  criar(): void {
    if (this.criando()) return;
    this.criando.set(true);
    this.erro.set('');
    this.service.criar({
      disciplina: this.disciplina, topico: this.topico, quantidade: this.quantidade, duracaoMinutos: this.duracaoMinutos,
    }).subscribe({
      next: simulado => this.router.navigate(['/client/simulados', simulado.id]),
      error: err => {
        this.criando.set(false);
        this.erro.set(err.status === 409 ? err.error?.message ?? 'Não há questões disponíveis com esses filtros.'
          : 'Não foi possível montar o simulado. Tente novamente.');
      },
    });
  }

  tentarDeNovo(): void {
    this.erro.set('');
    this.carregarOpcoes();
  }

  duracaoLabel(minutos: number | null): string {
    return minutos === null ? 'Sem limite' : `${minutos} min`;
  }

  private carregarOpcoes(): void {
    this.service.opcoes(this.disciplina).subscribe({
      next: opcoes => this.opcoes.set(opcoes),
      error: () => this.erro.set('Não foi possível carregar as questões disponíveis.'),
    });
  }
}
