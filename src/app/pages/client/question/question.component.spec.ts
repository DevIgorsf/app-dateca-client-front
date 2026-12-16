import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatRadioModule } from '@angular/material/radio';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { environment } from 'src/environments/environment';
import { QuestionComponent } from './question.component';

describe('Quiz', () => {
  let fixture: ComponentFixture<QuestionComponent>;
  let http: HttpTestingController;
  const url = environment.ApiUrl + '/questao';

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [QuestionComponent],
      imports: [ReactiveFormsModule, MatRadioModule, MatIconModule, MatCardModule, RouterLink],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(QuestionComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('mostra apenas as alternativas preenchidas e envia a letra original', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const id = '74f239ac-fa88-4fbb-83aa-9c01be9c5c21';
    http.expectOne(url + '/aluno').flush({
      id, statement: 'Quanto é 2 + 2?', alternativeA: '3', alternativeB: ' ', alternativeC: '4'
    });
    fixture.detectChanges();
    const page = fixture.nativeElement;
    expect(page.textContent).toContain('Quanto é 2 + 2?');
    expect(page.querySelectorAll('.choice').length).toBe(2);
    page.querySelectorAll('input')[1].click();
    fixture.detectChanges();
    page.querySelector('.qpage__button').click();
    const request = http.expectOne(url + '/answerQuestion/' + id);
    expect(request.request.body).toEqual({ correctAnswer: 'C' });
    request.flush({ answer: 'C', answerCorrect: 'C', result: true });
    expect(navigate).toHaveBeenCalledWith(['/client/quizz/resposta']);
  });

  it('não apresenta opções vazias durante a busca ou quando não há questões', () => {
    expect(fixture.nativeElement.querySelector('.choice')).toBeNull();
    http.expectOne(url + '/aluno').flush({}, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhuma questão disponível');
    expect(fixture.nativeElement.querySelector('.choice')).toBeNull();
    fixture.nativeElement.querySelector('button').click();
    http.expectOne(url + '/aluno').flush({ id: 1, statement: 'Avulsa', alternativeA: 'Sim', alternativeB: 'Não' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Avulsa');
  });
});
