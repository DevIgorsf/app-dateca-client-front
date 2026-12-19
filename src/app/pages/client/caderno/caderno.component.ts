import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ACERTOS_PARA_SAIR, Caderno, INTERVALO_DIAS_POR_CAIXA } from 'src/app/interfaces/caderno';
import { CadernoService } from 'src/app/service/caderno/caderno.service';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';
import { hojeEmBrasilia, quandoRevisar } from './caderno-datas';

/** Questões erradas agrupadas por tópico, com a caixa de cada uma e quando volta para revisão. */
@Component({
  selector: 'app-caderno',
  imports: [RouterLink, MatButtonModule, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './caderno.component.html',
  styleUrl: './caderno.component.scss',
})
export class CadernoComponent {
  private readonly service = inject(CadernoService);

  readonly filtroTopico = signal('');
  readonly filtrados = computed(() => {
    const lista = this.caderno()?.topicos ?? [];
    return this.filtroTopico() ? lista.filter(t => t.topico === this.filtroTopico()) : lista;
  });
  readonly caderno = signal<Caderno | null>(null);
  readonly erro = signal('');
  readonly intervalos = INTERVALO_DIAS_POR_CAIXA;
  readonly acertosParaSair = ACERTOS_PARA_SAIR;
  readonly hoje = hojeEmBrasilia();

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.filtroTopico.set('');
    this.erro.set('');
    this.service.listar().subscribe({
      next: caderno => this.caderno.set(caderno),
      error: () => this.erro.set('Não foi possível carregar o caderno de erros. Confira sua conexão e tente de novo.'),
    });
  }

  quando(dia: string): string {
    return quandoRevisar(dia, this.hoje);
  }
}
