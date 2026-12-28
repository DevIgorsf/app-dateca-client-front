import { ReportarErroComponent } from 'src/app/features/chamados/presentation/reportar-erro.component';
import { Component, DestroyRef, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { alternatives, QuestionMultipleChoice } from 'src/app/interfaces/questionMultipleChoice';
import { QuestionService } from 'src/app/service/question/question.service';
import { FiguraComponent } from 'src/app/shared/components/figura/figura.component';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';
import { MatIcon } from '@angular/material/icon';
import { MatCard } from '@angular/material/card';
import { MatRadioGroup, MatRadioButton } from '@angular/material/radio';

@Component({
    selector: 'app-question',
    templateUrl: './question.component.html',
    styleUrls: ['./question.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FiguraComponent, ReportarErroComponent, TextoCorridoPipe, RouterLink, MatIcon, MatCard, MatRadioGroup, FormsModule, ReactiveFormsModule, MatRadioButton]
})
export class QuestionComponent implements OnInit {

  private readonly service = inject(QuestionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly choice = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly question = signal<QuestionMultipleChoice | null>(null);
  readonly message = signal('');
  readonly sending = signal(false);
  options: ReturnType<typeof alternatives> = [];
  images: string[] = [];
  slideIndex = 0;

  ngOnInit() {
    this.loadQuestion();
  }

  loadQuestion() {
    this.message.set('');
    this.choice.reset();
    this.slideIndex = 0;
    this.service.getQuestaoAleatoria().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: question => {
        this.options = alternatives(question);
        this.images = (question.images ?? []).filter(i => !i.alternativeLabel).map(i =>
          `data:${i.contentType || 'image/jpeg'};base64,${i.imagem}`);
        this.question.set(question);
      },
      error: error => this.message.set(error.status === 404
        ? 'Nenhuma questão disponível para o quiz no momento.'
        : 'Não foi possível carregar a questão.')
    });
  }

  answerQuestion() {
    const question = this.question();
    if (!question || this.choice.invalid || this.sending()) return;
    this.sending.set(true);
    this.message.set('');
    this.service.answerQuestion(question, this.choice.value).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.router.navigate(['/client/quizz/resposta']),
      error: error => {
        this.sending.set(false);
        if (error.status === 404) this.question.set(null);
        this.message.set(error.status === 404
          ? 'Esta questão não está mais disponível.'
          : 'Não foi possível enviar sua resposta. Tente novamente.');
      }
    });
  }
}
