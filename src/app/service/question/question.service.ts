import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { QuestionMultipleChoice, QuizAnswer } from 'src/app/interfaces/questionMultipleChoice';
import { environment } from 'src/environments/environment';

const API = environment.ApiUrl;

@Injectable({ providedIn: 'root' })
export class QuestionService {
  lastResult?: { question: QuestionMultipleChoice; answer: QuizAnswer };

  constructor(private http: HttpClient) {}

  getQuestaoAleatoria() {
    this.lastResult = undefined;
    return this.http.get<QuestionMultipleChoice>(`${API}/questao/aluno`);
  }

  answerQuestion(question: QuestionMultipleChoice, correctAnswer: string) {
    return this.http.post<QuizAnswer>(`${API}/questao/answerQuestion/${question.id}`, { correctAnswer })
      .pipe(tap(answer => this.lastResult = { question, answer }));
  }
}
