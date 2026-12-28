import { ReportarErroComponent } from 'src/app/features/chamados/presentation/reportar-erro.component';
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { alternatives } from 'src/app/interfaces/questionMultipleChoice';
import { QuestionService } from 'src/app/service/question/question.service';
import { RouterLink } from '@angular/router';
import { FiguraComponent } from 'src/app/shared/components/figura/figura.component';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';
import { MatIcon } from '@angular/material/icon';
import { MatCard } from '@angular/material/card';

@Component({
    selector: 'app-question-resposta',
    templateUrl: './question-resposta.component.html',
    styleUrls: ['./question-resposta.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FiguraComponent, TextoCorridoPipe, ReportarErroComponent, RouterLink, MatIcon, MatCard]
})
export class QuestionRespostaComponent {

  readonly result = inject(QuestionService).lastResult;
  readonly options = this.result ? alternatives(this.result.question) : [];
  readonly images = (this.result?.question.images ?? []).filter(i => !i.alternativeLabel)
    .map(i => `data:${i.contentType || 'image/jpeg'};base64,${i.imagem}`);
}
