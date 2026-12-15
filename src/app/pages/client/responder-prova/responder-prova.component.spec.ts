import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ResponderProvaComponent } from './responder-prova.component';

describe('ResponderProvaComponent', () => {
  const api = environment.ApiUrl + '/prova/p1';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ResponderProvaComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'p1' }) } } },
      ],
    });
  });

  it('só envia uma vez e busca o ranking após a correção', () => {
    const fixture = TestBed.createComponent(ResponderProvaComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api + '/questoes/aluno').flush({
      id: 'p1', titulo: 'Simulado',
      questoes: [{ id: 'q1', statement: '2 + 2', alternativeA: '3', alternativeB: '4', imagens: [] }],
    });
    component.enviar();
    http.expectNone(api + '/responder');
    component.marcar('q1', 'B');
    component.enviar();
    component.enviar();
    const envio = http.expectOne(api + '/responder');
    expect(envio.request.method).toBe('POST');
    expect(envio.request.body.respostas).toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'B' }]);
    envio.flush({ acertos: 1, pontuacao: 7, totalQuestoes: 1, gabarito: [] });
    http.expectOne(api + '/ranking').flush([]);
    expect(component.resultado()?.acertos).toBe(1);
    component.enviar();
    http.verify();
  });
});
