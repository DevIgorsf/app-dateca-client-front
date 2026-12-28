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

  it('prova excluída mostra o aviso com saídas; falha de rede permite tentar de novo', () => {
    entrar();
    http.expectOne(api + '/questoes/aluno').flush(null, { status: 404, statusText: 'Not Found' });
    expect(texto()).toContain('Prova indisponível');
    expect(texto()).toContain('Ver provas disponíveis');
    expect(texto()).not.toContain('Tentar de novo');

    tela.abrir();
    cair('/questoes/aluno');
    expect(texto()).toContain('A prova não abriu');
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find(b => b.textContent!.includes('Tentar de novo'))!.click();
    expect(texto()).toContain('Carregando prova');
    http.expectOne(api + '/questoes/aluno').flush({
      id: 'p1', titulo: 'Redes', questoes: [questao('q1')], totalQuestoes: 1, duracaoMinutos: null, tentativa: null,
    });
    expect(texto()).not.toContain('A prova não abriu');
    fixture.destroy();
    http.verify();
  });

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

  it('volta a contar depois de um envio que falhou e envia sozinha no fim do tempo', fakeAsync(() => {
    abrir({ q1: 'A', q2: 'B' }, 60);
    tick(10_000);
    tela.enviar();
    cair('/responder');
    expect(tela.erro()).toContain('Não foi possível enviar.');
    tick(20_000);
    expect(tela.cronometro.restanteMs()).toBeLessThanOrEqual(30_000);
    http.expectNone(api + '/responder');
    tick(30_000);
    http.expectOne(api + '/responder').flush({ ...resultado, gabaritoDisponivel: false });
    expect(tela.resultado()).not.toBeNull();
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('envia uma vez quando o tempo acaba durante um envio que falha', fakeAsync(() => {
    abrir({ q1: 'A', q2: 'B' }, 5);
    tela.enviar();
    tick(10_000);
    cair('/responder');
    cair('/responder');
    expect(tela.erro()).toContain('O tempo acabou, mas o envio falhou.');
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('salva de novo, com as marcações atuais, quando a rede volta', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    salvas().error(new ProgressEvent('error'));
    expect(texto()).not.toContain('Respostas salvas');
    tick(4999);
    http.expectNone(api + '/tentativa/respostas');
    tick(1);
    salvas().flush(null, { status: 503, statusText: 'Unavailable' });
    tela.marcar('q2', 'B');
    tick(1500);
    const pedido = salvas();
    expect(pedido.request.body.respostas.length).toBe(2);
    pedido.flush(tentativa({ q1: 'A', q2: 'B' }));
    expect(texto()).toContain('Respostas salvas');
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('não sobrepõe salvamentos em rede lenta', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    const lento = salvas();
    tela.marcar('q1', 'C');
    tick(20_000);
    http.expectNone(api + '/tentativa/respostas');
    lento.flush(tentativa({ q1: 'A' }));
    tick(1500);
    const seguinte = salvas();
    expect(seguinte.request.body.respostas).toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'C' }]);
    seguinte.flush(tentativa({ q1: 'C' }));
    fixture.destroy();
    http.verify();
  }));

  it('salva a última marcação ao sair da tela, sem repetir se falhar', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    fixture.destroy();
    salvas().error(new ProgressEvent('error'));
    tick(120_000);
    http.verify();
  }));

  it('ao sair com um salvamento em curso, manda a marcação mais nova em seguida', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    const emCurso = salvas();
    tela.marcar('q1', 'D');
    fixture.destroy();
    http.expectNone(api + '/tentativa/respostas');
    emCurso.flush(tentativa({ q1: 'A' }));
    const ultimo = salvas();
    expect(ultimo.request.body.respostas).toEqual([{ provaQuestaoId: 'q1', respostaEscolhida: 'D' }]);
    ultimo.flush(tentativa({ q1: 'D' }));
    http.verify();
  }));

  it('salva no fim do tempo a marcação que o envio automático não conseguiu levar', fakeAsync(() => {
    abrir({}, 3);
    tick(2500);
    tela.marcar('q1', 'A');
    tick(500);
    cair('/responder');
    tick(1500);
    salvas().flush(tentativa({ q1: 'A' }));
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('não volta a contar nem a enviar se o envio falha depois de sair da tela', fakeAsync(() => {
    abrir({ q1: 'A' }, 30);
    tela.marcar('q2', 'B');
    tela.enviar();
    fixture.destroy();
    cair('/responder');
    salvas().flush(tentativa({ q1: 'A', q2: 'B' }));
    tick(120_000);
    http.verify();
  }));

  it('para de salvar quando um rascunho em curso falha depois do envio aceito', fakeAsync(() => {
    abrir({ q2: 'B' });
    tela.marcar('q1', 'A');
    tick(1500);
    const emCurso = salvas();
    tela.enviar();
    http.expectOne(api + '/responder').flush({ ...resultado, gabaritoDisponivel: false });
    emCurso.error(new ProgressEvent('error'));
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('não conta nem envia se a prova chega depois de sair da tela', fakeAsync(() => {
    entrar();
    const carga = http.expectOne(api + '/questoes/aluno');
    fixture.destroy();
    carga.flush({
      id: 'p1', titulo: 'Redes', questoes: [questao('q1')], totalQuestoes: 1, duracaoMinutos: 1,
      tentativa: tentativa({ q1: 'A' }, 30),
    });
    tick(120_000);
    http.verify();
  }));

  it('salva na hora quando a página é fechada e não repete depois', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    window.dispatchEvent(new Event('pagehide'));
    const pedido = salvas();
    expect(pedido.request.keepalive).toBeTrue();
    pedido.flush(tentativa({ q1: 'A' }));
    window.dispatchEvent(new Event('pagehide'));
    tick(120_000);
    fixture.destroy();
    window.dispatchEvent(new Event('pagehide'));
    http.verify();
  }));

  it('ao fechar com um rascunho em curso, manda as respostas mais novas no lugar dele', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    const emCurso = salvas();
    tela.marcar('q2', 'B');
    window.dispatchEvent(new Event('pagehide'));
    expect(emCurso.cancelled).toBeTrue();
    const pedido = http.match(r => r.method === 'PUT').find(p => !p.cancelled)!;
    expect(pedido.request.body.respostas.length).toBe(2);
    pedido.flush(tentativa({ q1: 'A', q2: 'B' }));
    tick(120_000);
    fixture.destroy();
    http.verify();
  }));

  it('ao fechar durante o envio final, não manda rascunho: o envio já leva tudo', fakeAsync(() => {
    abrir({ q1: 'A' });
    tela.marcar('q2', 'B');
    tela.enviar();
    window.dispatchEvent(new Event('pagehide'));
    http.expectNone(r => r.method === 'PUT');
    const envio = http.expectOne(api + '/responder');
    expect(envio.request.keepalive).toBeTrue();
    envio.flush({ ...resultado, gabaritoDisponivel: false });
    fixture.destroy();
    http.verify();
  }));
});
