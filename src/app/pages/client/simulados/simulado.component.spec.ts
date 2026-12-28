import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SimuladoComponent } from './simulado.component';

describe('SimuladoComponent', () => {
  const api = environment.ApiUrl + '/simulado/s1';
  const questao = {
    questao: { id: 'q1', statement: '2 + 2', alternativeA: '3', alternativeB: '4', imagens: [] },
    origem: 'Prova 1', topico: 'Aritmética', respostaEscolhida: 'A',
    correctAnswer: null, correta: null, comment: null, gabaritoRetido: false,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SimuladoComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: 's1' })) } },
      ],
    });
  });

  it('restaura o rascunho e finaliza com as respostas marcadas', () => {
    const fixture = TestBed.createComponent(SimuladoComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const agora = new Date().toISOString();
    http.expectOne(api).flush({
      id: 's1', filtros: [], duracaoMinutos: null, iniciadoEm: agora, prazo: null, agora,
      toleranciaSegundos: 30, rascunhoSalvoEm: agora, finalizado: false, finalizadoEm: null,
      envioAutomatico: false, acertos: null, totalQuestoes: 1, questoes: [questao],
    });
    expect(component.escolhas()).toEqual({ q1: 'A' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Prova 1');
    expect(fixture.nativeElement.textContent).withContext('o tópico daria uma dica').not.toContain('Aritmética');

    component.finalizar();
    const envio = http.expectOne(api + '/finalizar');
    expect(envio.request.body.respostas).toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'A' }]);
    http.verify();
  });
});
