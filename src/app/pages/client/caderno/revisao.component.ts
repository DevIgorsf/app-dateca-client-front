import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ResultadoRevisao, Revisao } from 'src/app/interfaces/caderno';
import { ProvaAlternative } from 'src/app/interfaces/prova';
import { CadernoService } from 'src/app/service/caderno/caderno.service';
import { QuestaoAlternativasComponent } from 'src/app/shared/components/questao-alternativas/questao-alternativas.component';
import { hojeEmBrasilia, quandoRevisar } from './caderno-datas';

/** Revisões vencidas hoje, uma questão por vez. A correção sai logo depois de cada resposta. */
@Component({
  selector: 'app-revisao',
  imports: [RouterLink, MatButtonModule, QuestaoAlternativasComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './revisao.component.html',
  styleUrl: './revisao.component.scss',
})
export class RevisaoComponent {
  private readonly service = inject(CadernoService);

  readonly fila = signal<Revisao[] | null>(null);
  readonly totalHoje = signal(0);
  readonly indice = signal(0);
  readonly escolha = signal<ProvaAlternative | null>(null);
  readonly resultado = signal<ResultadoRevisao | null>(null);
  readonly enviando = signal(false);
  readonly acertos = signal(0);
  readonly respondidas = signal(0);
  readonly erro = signal('');

  readonly atual = computed(() => this.fila()?.[this.indice()] ?? null);
  readonly terminou = computed(() => {
    const fila = this.fila();
    return !!fila && this.indice() >= fila.length;
  });

  constructor() {
    this.carregar();
  }

  responder(): void {
    const item = this.atual();
    const escolha = this.escolha();
    if (!item || !escolha || this.enviando() || this.resultado()) return;
    this.enviando.set(true);
    this.erro.set('');
    this.service.revisar(item.itemId, escolha).subscribe({
      next: resultado => {
        this.enviando.set(false);
        this.resultado.set(resultado);
        this.respondidas.update(n => n + 1);
        if (resultado.correta) this.acertos.update(n => n + 1);
        this.totalHoje.set(resultado.restantesHoje);
      },
      error: err => {
        this.enviando.set(false);
        if (err.status === 409) {
          // Já revisada em outra aba, ou a questão sumiu: segue para a próxima.
          this.proxima();
        } else {
          this.erro.set('Não foi possível enviar. Tente novamente.');
        }
      },
    });
  }

  proxima(): void {
    this.resultado.set(null);
    this.escolha.set(null);
    this.indice.update(i => i + 1);
  }

  /** A fila vem em lotes de 50; ao fim do lote, busca o resto. */
  carregar(): void {
    this.fila.set(null);
    this.indice.set(0);
    this.service.revisoesDeHoje().subscribe({
      next: revisoes => {
        this.fila.set(revisoes.itens);
        this.totalHoje.set(revisoes.total);
      },
      error: () => this.erro.set('Não foi possível carregar as revisões de hoje.'),
    });
  }

  mensagem(resultado: ResultadoRevisao): string {
    if (resultado.concluida) return 'Quatro acertos seguidos: a questão saiu do caderno.';
    const quando = quandoRevisar(resultado.proximaRevisao!, hojeEmBrasilia());
    return resultado.correta
      ? `Ela volta ${quando}, na caixa ${resultado.caixa}.`
      : `Ela volta para a caixa 1 e aparece de novo ${quando}.`;
  }
}
