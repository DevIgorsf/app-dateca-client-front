import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ProvaAluno, ProvaAlternative, ProvaRankingDTO, ResultadoProva } from 'src/app/interfaces/prova';
import { ProvaService } from 'src/app/service/prova/prova.service';

@Component({
  selector: 'app-responder-prova',
  imports: [RouterLink, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './responder-prova.component.html',
  styleUrl: './responder-prova.component.scss',
})
export class ResponderProvaComponent {
  private readonly service = inject(ProvaService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  readonly prova = signal<ProvaAluno | null>(null);
  readonly resultado = signal<ResultadoProva | null>(null);
  readonly ranking = signal<ProvaRankingDTO[] | null>(null);
  readonly escolhas = signal<Record<string, ProvaAlternative>>({});
  readonly enviando = signal(false);
  readonly erro = signal('');
  readonly letras: ProvaAlternative[] = ['A', 'B', 'C', 'D', 'E'];

  constructor() {
    this.service.paraAluno(this.id).subscribe({
      next: prova => this.prova.set(prova),
      error: err => {
        this.erro.set(err.status === 409 ? 'Prova encerrada, ainda indisponível ou já respondida.' :
          'Não foi possível abrir esta prova.');
        this.carregarRanking();
      },
    });
  }

  marcar(id: string, letra: ProvaAlternative): void {
    this.escolhas.update(atual => ({ ...atual, [id]: letra }));
  }

  completa(): boolean {
    return !!this.prova()?.questoes.every(q => this.escolhas()[q.id]);
  }

  enviar(): void {
    const prova = this.prova();
    if (!prova || this.enviando() || this.resultado() || !prova.questoes.every(q => this.escolhas()[q.id])) return;
    this.enviando.set(true);
    this.erro.set('');
    this.service.responder(this.id, this.escolhas()).subscribe({
      next: resultado => {
        this.resultado.set(resultado);
        this.enviando.set(false);
        this.carregarRanking();
      },
      error: err => {
        this.enviando.set(false);
        if (err.status === 409) {
          this.prova.set(null);
          this.erro.set('Esta prova não aceita mais respostas.');
          this.carregarRanking();
        } else {
          this.erro.set('Não foi possível enviar. Confira sua conexão e tente novamente.');
        }
      },
    });
  }

  private carregarRanking(): void {
    this.service.getRankingProva(this.id).subscribe({
      next: ranking => this.ranking.set(ranking),
      error: () => this.erro.update(msg => (msg + ' Ranking indisponível.').trim()),
    });
  }
}
