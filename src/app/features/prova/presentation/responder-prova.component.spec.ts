import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ResponderProvaComponent } from './responder-prova.component';

describe('ResponderProvaComponent', () => {
  const api = environment.ApiUrl + '/prova/p1';
  const questoes = [{ id: 'q1', statement: '2 + 2', alternativeA: '3', alternativeB: '4', imagens: [] }];
  const resultadoVisivel = {
    acertos: 1, pontuacao: 7, totalQuestoes: 1, gabarito: [],
    gabaritoDisponivel: true, gabaritoLiberadoEm: null, envioAutomatico: false,
  };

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
      id: 'p1', titulo: 'Simulado', questoes, totalQuestoes: 1, duracaoMinutos: null, tentativa: null,
    });
    component.enviar();
    http.expectNone(api + '/responder');
    expect(component.confirmandoEnvio()).toBeTrue();
    component.marcar('q1', 'B');
    component.enviar();
    component.enviar();
    const envio = http.expectOne(api + '/responder');
    expect(envio.request.method).toBe('POST');
    expect(envio.request.body.respostas).toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'B' }]);
    envio.flush(resultadoVisivel);
    http.expectOne(api + '/ranking').flush([]);
    expect(component.resultado()?.acertos).toBe(1);
    component.enviar();
    http.verify();
  });

  it('envia em branco depois da confirmação e não busca ranking no modo prova', () => {
    const fixture = TestBed.createComponent(ResponderProvaComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api + '/questoes/aluno').flush({
      id: 'p1', titulo: 'Prova', questoes, totalQuestoes: 1, duracaoMinutos: null, gabaritoAoFinal: true, tentativa: null,
    });
    component.enviar();
    component.enviar();
    const envio = http.expectOne(api + '/responder');
    expect(envio.request.body.respostas).toEqual([]);
    envio.flush({ ...resultadoVisivel, acertos: null, pontuacao: null, gabaritoDisponivel: false });
    http.expectNone(api + '/ranking');
    http.verify();
  });

  it('prova com duração só mostra as questões depois de iniciar e envia sozinha quando o tempo zera', fakeAsync(() => {
    const fixture = TestBed.createComponent(ResponderProvaComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api + '/questoes/aluno').flush({
      id: 'p1', titulo: 'Cronometrada', questoes: [], totalQuestoes: 1, duracaoMinutos: 1, tentativa: null,
    });
    expect(component.aguardandoInicio()).toBeTrue();

    component.iniciar();
    const agora = new Date().toISOString();
    http.expectOne(api + '/iniciar').flush({
      id: 'p1', titulo: 'Cronometrada', questoes, totalQuestoes: 1, duracaoMinutos: 1,
      tentativa: {
        iniciadoEm: agora, agora, prazo: new Date(Date.parse(agora) + 3000).toISOString(),
        toleranciaSegundos: 30, respostas: [{ provaQuestaoId: 'q1', respostaEscolhida: 'A' }], rascunhoSalvoEm: agora,
      },
    });
    expect(component.escolhas()).toEqual({ q1: 'A' });

    component.marcar('q1', 'B');
    tick(1500);
    expect(http.expectOne(api + '/tentativa/respostas').request.body.respostas)
      .toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'B' }]);

    tick(2000);
    const envio = http.expectOne(api + '/responder');
    expect(envio.request.body.respostas).toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'B' }]);
    envio.flush({ ...resultadoVisivel, envioAutomatico: false });
    http.expectOne(api + '/ranking').flush([]);
    http.verify();
  }));
});
