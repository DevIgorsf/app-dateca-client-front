import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { alternatives } from 'src/app/interfaces/questionMultipleChoice';
import { QuestionService } from 'src/app/service/question/question.service';

@Component({
    selector: 'app-question-resposta',
    templateUrl: './question-resposta.component.html',
    styleUrls: ['./question-resposta.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class QuestionRespostaComponent {

  readonly result = inject(QuestionService).lastResult;
  readonly options = this.result ? alternatives(this.result.question) : [];
}
