import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from 'src/environments/environment';
import { QuestaoDoDia } from '../domain/questao-do-dia';
import { QuestaoDoDiaComponent } from './questao-do-dia.component';

const API = environment.ApiUrl + '/questao/do-dia';

const questao = {
  id: 'q1', statement: 'Qual a conduta?', alternativeA: 'Observar', alternativeB: 'Operar', alternativeC: 'Medicar',
  alternativeD: null, alternativeE: null, images: [], provaTitulo: 'ENARE 2025', numeroQuestao: 12,
};

async function estabilizar(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('QuestaoDoDiaComponent', () => {
  let fixture: ComponentFixture<QuestaoDoDiaComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [QuestaoDoDiaComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(QuestaoDoDiaComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  function responder() {
    return tela.querySelector('button') as HTMLButtonElement;
  }

  it('responde uma vez e mostra a correção', async () => {
    http.expectOne(API).flush({ dia: '2026-12-22', questao, resposta: null } satisfies QuestaoDoDia);
    await estabilizar(fixture);
    expect(tela.textContent).toContain('ENARE 2025 · questão 12');
    expect(tela.querySelectorAll('input[type=radio]').length).toBe(3);
    expect(responder().disabled).toBeTrue();
    (tela.querySelectorAll('input[type=radio]')[0] as HTMLInputElement).click();
    await estabilizar(fixture);
    responder().click();
    const pedido = http.expectOne({ method: 'POST', url: API + '/responder' });
    expect(pedido.request.body).toEqual({ resposta: 'A' });
    pedido.flush({ dia: '2026-12-22', questao,
      resposta: { answerCorrect: 'C', answer: 'A', result: false, comment: 'Medicar primeiro.' } } satisfies QuestaoDoDia);
    await estabilizar(fixture);
    expect(tela.querySelector('[role=status]')?.textContent).toContain('A resposta certa é C.');
    expect(tela.textContent).toContain('Medicar primeiro.');
    expect(tela.querySelector('label.errada')?.textContent).toContain('Observar');
    expect(tela.querySelector('label.certa')?.textContent).toContain('Medicar');
    expect(tela.textContent).not.toContain('Responder');
  });

  it('já respondida em outro aparelho, carrega a correção gravada', async () => {
    http.expectOne(API).flush({ dia: '2026-12-22', questao, resposta: null });
    await estabilizar(fixture);
    (tela.querySelectorAll('input[type=radio]')[2] as HTMLInputElement).click();
    await estabilizar(fixture);
    responder().click();
    http.expectOne(API + '/responder').flush({ message: 'Você já respondeu' }, { status: 409, statusText: 'Conflict' });
    http.expectOne(API).flush({ dia: '2026-12-22', questao,
      resposta: { answerCorrect: 'C', answer: 'C', result: true, comment: null } });
    await estabilizar(fixture);
    expect(tela.querySelector('[role=status]')?.textContent).toContain('Você acertou!');
  });

  it('não aparece sem questão no dia', async () => {
    http.expectOne(API).flush(null, { status: 404, statusText: 'Not Found' });
    await estabilizar(fixture);
    expect(tela.querySelector('section')).toBeNull();
  });
});
