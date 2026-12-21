import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ResponderProvaComponent } from './responder-prova.component';

const api = environment.ApiUrl + '/prova/p1';
const questao = (id: string) => ({ id, statement: id, alternativeA: '3', alternativeB: '4', imagens: [] });
const resultado = {
  acertos: 1, pontuacao: 7, totalQuestoes: 2, gabarito: [],
  gabaritoDisponivel: true, gabaritoLiberadoEm: null, envioAutomatico: false,
};

describe('Tentativa com falha de rede e retomada', () => {
  let fixture: ComponentFixture<ResponderProvaComponent>;
  let tela: ResponderProvaComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ResponderProvaComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'p1' }) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  const cair = (url: string) => http.expectOne(api + url).error(new ProgressEvent('error'));
  const texto = () => { fixture.detectChanges(); return (fixture.nativeElement as HTMLElement).textContent!; };
  const salvas = () => http.expectOne({ method: 'PUT', url: api + '/tentativa/respostas' });

  function entrar() {
    fixture = TestBed.createComponent(ResponderProvaComponent);
    tela = fixture.componentInstance;
  }
  function tentativa(respostas: Record<string, string> = {}, segundos: number | null = null) {
    const agora = new Date().toISOString();
    return {
      iniciadoEm: agora, agora, prazo: segundos === null ? null : new Date(Date.parse(agora) + segundos * 1000).toISOString(),
      toleranciaSegundos: 30, rascunhoSalvoEm: Object.keys(respostas).length ? agora : null,
      respostas: Object.entries(respostas).map(([provaQuestaoId, respostaEscolhida]) => ({ provaQuestaoId, respostaEscolhida })),
    };
  }
  function abrir(respostas: Record<string, string> = {}, segundos: number | null = null) {
    entrar();
    http.expectOne(api + '/questoes/aluno').flush({
      id: 'p1', titulo: 'Redes', descricao: null, questoes: [questao('q1'), questao('q2')], totalQuestoes: 2,
      duracaoMinutos: segundos === null ? null : 1, gabaritoAoFinal: false, gabaritoLiberadoEm: null,
      tentativa: tentativa(respostas, segundos),
    });
  }

  it('retoma do servidor o que foi salvo antes de sair', () => {
    abrir({ q1: 'B' }, 600);
    expect(tela.escolhas()).toEqual({ q1: 'B' });
    expect(texto()).toContain('1 de 2 respondidas');
    expect(texto()).toContain('Respostas salvas');
    expect(tela.cronometro.restanteMs()).toBeGreaterThan(590_000);
    fixture.destroy();
    http.verify();
  });

  it('permite tentar iniciar de novo quando a rede cai', () => {
    entrar();
    http.expectOne(api + '/questoes/aluno').flush({
      id: 'p1', titulo: 'Redes', questoes: [], totalQuestoes: 2, duracaoMinutos: 1, tentativa: null,
    });
    tela.iniciar();
    tela.iniciar();
    cair('/iniciar');
    expect(tela.aguardandoInicio()).toBeTrue();
    expect(tela.erro()).toBe('Não foi possível abrir esta prova.');
    tela.iniciar();
    http.expectOne(api + '/iniciar').flush({
      id: 'p1', titulo: 'Redes', questoes: [questao('q1')], totalQuestoes: 1, duracaoMinutos: 1, tentativa: tentativa({}, 60),
    });
    expect(tela.aguardandoInicio()).toBeFalse();
    fixture.destroy();
    http.verify();
  });

  it('mantém as respostas quando o envio falha e, se ele já tinha chegado, mostra o resultado', () => {
    abrir({ q1: 'A', q2: 'B' });
    tela.enviar();
    tela.marcar('q1', 'C');
    expect(tela.escolhas()).toEqual({ q1: 'A', q2: 'B' });
    cair('/responder');
    expect(tela.erro()).toBe('Não foi possível enviar. Confira sua conexão e tente novamente.');
    expect(tela.escolhas()).toEqual({ q1: 'A', q2: 'B' });

    tela.enviar();
    http.expectOne(api + '/responder').flush({ message: 'Você já respondeu esta prova' }, { status: 409, statusText: 'Conflict' });
    http.expectOne(api + '/resultado').flush(resultado);
    http.expectOne(api + '/ranking').flush([]);
    expect(tela.resultado()?.acertos).toBe(1);
    expect(tela.erro()).toBe('');
    tela.enviar();
    fixture.destroy();
    http.verify();
  });

  it('abre o resultado quando a tentativa terminou fora desta tela', () => {
    entrar();
    http.expectOne(api + '/questoes/aluno')
      .flush({ message: 'O tempo acabou. As respostas salvas foram enviadas.' }, { status: 409, statusText: 'Conflict' });
    http.expectOne(api + '/resultado').flush({ ...resultado, envioAutomatico: true });
    http.expectOne(api + '/ranking').flush([]);
    expect(texto()).toContain('Enviamos as respostas que você tinha marcado.');
    http.verify();
  });

  it('explica a recusa quando não há resultado', () => {
    entrar();
    http.expectOne(api + '/questoes/aluno').flush({ message: 'Prova agendada.' }, { status: 409, statusText: 'Conflict' });
    http.expectOne(api + '/resultado').flush(null, { status: 404, statusText: 'Not Found' });
    cair('/ranking');
    expect(texto()).toContain('Prova agendada. Ranking indisponível.');
    http.verify();
  });

  it('envia um só rascunho para marcações seguidas e nada depois do envio', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1000);
    tela.marcar('q2', 'B');
    tick(1499);
    http.expectNone(api + '/tentativa/respostas');
    tick(1);
    const pedido = salvas();
    expect(pedido.request.body.respostas).toEqual([
      { provaQuestaoId: 'q1', respostaEscolhida: 'A' }, { provaQuestaoId: 'q2', respostaEscolhida: 'B' }]);
    pedido.flush(tentativa({ q1: 'A', q2: 'B' }));
    expect(texto()).toContain('Respostas salvas');

    tela.marcar('q2', 'C');
    tela.enviar();
    http.expectOne(api + '/responder').flush({ ...resultado, gabaritoDisponivel: false });
    tick(120_000);
    fixture.destroy();
    tick(120_000);
    http.verify();
  }));

  it('não anuncia respostas salvas quando o salvamento falha', fakeAsync(() => {
    abrir({ q1: 'A' });
    tela.marcar('q1', 'B');
    tick(1500);
    salvas().flush(null, { status: 409, statusText: 'Conflict' });
    expect(texto()).not.toContain('Respostas salvas');
    expect(tela.escolhas()).toEqual({ q1: 'B' });
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('avisa quando o tempo acaba sem rede', fakeAsync(() => {
    abrir({ q1: 'A' }, 3);
    tick(3000);
    cair('/responder');
    expect(tela.erro()).toContain('O tempo acabou, mas o envio falhou.');
    expect(tela.cronometro.restanteMs()).toBe(0);
    fixture.destroy();
    http.match(() => true);
  }));
});
