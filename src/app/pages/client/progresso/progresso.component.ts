import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Conquista, Progresso } from 'src/app/interfaces/progresso';
import { ProgressoService } from 'src/app/service/progresso/progresso.service';
import { ProgressoSemanaComponent } from 'src/app/shared/components/progresso-semana/progresso-semana.component';

const META_MINIMA = 5;
const META_MAXIMA = 1000;

/** Sequência, meta semanal (editável) e conquistas do aluno. */
@Component({
  selector: 'app-progresso',
  imports: [DatePipe, FormsModule, MatButtonModule, MatIconModule, ProgressoSemanaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progresso.component.html',
  styleUrl: './progresso.component.scss',
})
export class ProgressoComponent {
  private readonly service = inject(ProgressoService);

  readonly metaMinima = META_MINIMA;
  readonly metaMaxima = META_MAXIMA;
  readonly progresso = signal<Progresso | null>(null);
  readonly conquistas = signal<Conquista[] | null>(null);
  readonly erro = signal('');
  readonly editandoMeta = signal(false);
  readonly salvandoMeta = signal(false);
  readonly erroMeta = signal('');
  novaMeta = 30;
  readonly textoNovas = computed(() => (this.progresso()?.novasConquistas ?? []).map(c => c.titulo).join(', '));

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.erro.set('');
    this.service.progresso().subscribe({
      next: progresso => {
        this.progresso.set(progresso);
        this.novaMeta = progresso.meta.questoes;
        // As conquistas vêm depois do progresso, que é quem desbloqueia as novas.
        this.service.conquistas().subscribe({
          next: lista => this.conquistas.set(lista),
          error: () => this.erro.set('Não foi possível carregar as conquistas.'),
        });
      },
      error: () => this.erro.set('Não foi possível carregar seu progresso.'),
    });
  }

  salvarMeta(): void {
    const valor = Math.round(Number(this.novaMeta));
    if (!(valor >= META_MINIMA && valor <= META_MAXIMA)) {
      this.erroMeta.set(`Escolha de ${META_MINIMA} a ${META_MAXIMA} questões.`);
      return;
    }
    this.salvandoMeta.set(true);
    this.erroMeta.set('');
    this.service.definirMeta(valor).subscribe({
      next: meta => {
        this.salvandoMeta.set(false);
        this.editandoMeta.set(false);
        this.progresso.update(p => p && { ...p, meta });
      },
      error: () => {
        this.salvandoMeta.set(false);
        this.erroMeta.set('Não foi possível salvar a meta.');
      },
    });
  }
}
