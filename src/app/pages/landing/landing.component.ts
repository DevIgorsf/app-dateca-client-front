import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QuizDemoComponent } from './quiz-demo.component';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, QuizDemoComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingComponent {
  readonly semana = [
    { dia: 'Seg', respostas: 4, acertos: 3 },
    { dia: 'Ter', respostas: 6, acertos: 5 },
    { dia: 'Qua', respostas: 5, acertos: 3 },
    { dia: 'Qui', respostas: 8, acertos: 7 },
    { dia: 'Sex', respostas: 7, acertos: 6 },
    { dia: 'Sáb', respostas: 0, acertos: 0 },
    { dia: 'Dom', respostas: 0, acertos: 0 },
  ];
}
