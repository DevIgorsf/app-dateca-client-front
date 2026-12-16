import { TestBed } from '@angular/core/testing';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { provideRouter, RouterLink } from '@angular/router';
import { QuestionService } from 'src/app/service/question/question.service';
import { QuestionRespostaComponent } from './question-resposta.component';

describe('Correção do quiz', () => {
  it('destaca o gabarito e a resposta errada sem preencher letras ausentes', () => {
    const lastResult = {
      question: { statement: 'Teste', alternativeA: 'Sim', alternativeD: 'Não' },
      answer: { answer: 'D', answerCorrect: 'A', result: false }
    };
    TestBed.configureTestingModule({
      declarations: [QuestionRespostaComponent],
      imports: [MatIconModule, MatCardModule, RouterLink],
      providers: [provideRouter([]), { provide: QuestionService, useValue: { lastResult } }]
    });
    const fixture = TestBed.createComponent(QuestionRespostaComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement;
    expect(page.querySelectorAll('.choice').length).toBe(2);
    expect(page.querySelector('.choice--correct').textContent).toContain('Sim');
    expect(page.querySelector('.choice--wrong').textContent).toContain('Não');
  });
});
