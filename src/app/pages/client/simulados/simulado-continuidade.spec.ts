import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, ParamMap, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SimuladoComponent } from './simulado.component';

const api = environment.ApiUrl + '/simulado/';

describe('Simulado com falha de rede e retomada', () => {
  let fixture: ComponentFixture<SimuladoComponent>;
  let tela: SimuladoComponent;
  let http: HttpTestingController;
  let rota: BehaviorSubject<ParamMap>;

  beforeEach(() => {
    rota = new BehaviorSubject(convertToParamMap({ id: 's1' }));
    TestBed.configureTestingModule({
      imports: [SimuladoComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: rota } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  const cair = (url: string) => http.expectOne(api + url).error(new ProgressEvent('error'));
  const salvas = (id = 's1') => http.expectOne({ method: 'PUT', url: `${api}${id}/respostas` });
  const salvo = () => ({ rascunhoSalvoEm: new Date().toISOString() });
  const enviadas = (pedido: { request: { body: unknown } }) => (pedido.request.body as { respostas: unknown }).respostas;
  const resposta = (provaQuestaoId: string, respostaEscolhida: string) => ({ provaQuestaoId, respostaEscolhida });

  function simulado(id: string, respostas: Record<string, string> = {}, segundos: number | null = null, finalizado = false) {
    const agora = new Date().toISOString();
    return {
      id, filtros: [], duracaoMinutos: segundos === null ? null : 1, iniciadoEm: agora, agora,
      prazo: segundos === null ? null : new Date(Date.parse(agora) + segundos * 1000).toISOString(),
      toleranciaSegundos: 30, rascunhoSalvoEm: null, finalizado, finalizadoEm: finalizado ? agora : null,
      envioAutomatico: false, acertos: finalizado ? 1 : null, totalQuestoes: 2,
      questoes: ['q1', 'q2'].map(q => ({
        questao: { id: q, statement: q, alternativeA: '3', alternativeB: '4', imagens: [] },
        origem: 'Prova 1', topico: 'Redes', respostaEscolhida: respostas[q] ?? null,
        correctAnswer: null, correta: null, comment: null, gabaritoRetido: false,
      })),
    };
  }
  function entrar() {
    fixture = TestBed.createComponent(SimuladoComponent);
    tela = fixture.componentInstance;
  }
  function abrir(respostas: Record<string, string> = {}, segundos: number | null = null) {
    entrar();
    http.expectOne(api + 's1').flush(simulado('s1', respostas, segundos));
  }
  function encerrar() {
    fixture.destroy();
    tick(120_000);
    http.verify();
  }

  it('volta a contar quando o envio falha e envia sozinho no fim do tempo', fakeAsync(() => {
    abrir({ q1: 'A', q2: 'B' }, 30);
    tela.finalizar();
    tick(5000);
    cair('s1/finalizar');
    tick(2000);
    expect(tela.cronometro.restanteMs()).toBeLessThanOrEqual(23_000);
    tick(23_000);
    http.expectOne(api + 's1/finalizar').flush(simulado('s1', {}, 30, true));
    encerrar();
  }));

  it('repete o rascunho com espera crescente até a rede voltar', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    cair('s1/respostas');
    expect(tela.rascunhoSalvo()).toBeFalse();
    tick(5000);
    cair('s1/respostas');
    tick(10_000);
    salvas().flush(salvo());
    expect(tela.rascunhoSalvo()).toBeTrue();
    encerrar();
  }));

  it('não repete o rascunho recusado pelo servidor', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    salvas().flush({}, { status: 409, statusText: 'Conflict' });
    tick(120_000);
    encerrar();
  }));

  it('salva um rascunho por vez para o antigo não apagar o novo', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    const primeiro = salvas();
    tela.marcar('q1', 'B');
    tick(5000);
    http.expectNone(api + 's1/respostas');
    primeiro.flush(salvo());
    tick(1500);
    const segundo = salvas();
    expect(enviadas(segundo)).toEqual([resposta('q1', 'B')]);
    segundo.flush(salvo());
    encerrar();
  }));

  it('salva ao sair da tela sem esperar', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    fixture.destroy();
    const pedido = salvas();
    expect(enviadas(pedido)).toEqual([resposta('q1', 'A')]);
    pedido.flush(salvo());
    encerrar();
  }));

  it('salva a última marcação quando o envio do fim do tempo falha', fakeAsync(() => {
    abrir({}, 3);
    tick(2500);
    tela.marcar('q1', 'A');
    tick(500);
    cair('s1/finalizar');
    tick(1500);
    const pedido = salvas();
    expect(enviadas(pedido)).toEqual([resposta('q1', 'A')]);
    pedido.flush(salvo());
    encerrar();
  }));

  it('ao trocar de simulado, salva no anterior as respostas do anterior', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    tick(1500);
    const emCurso = salvas();
    tela.marcar('q2', 'B');
    rota.next(convertToParamMap({ id: 's2' }));
    http.expectOne(api + 's2').flush(simulado('s2', { q1: 'B' }));
    emCurso.flush(salvo());
    const ultimo = salvas();
    expect(enviadas(ultimo)).toEqual([resposta('q1', 'A'), resposta('q2', 'B')]);
    ultimo.flush(salvo());
    expect(tela.escolhas()).toEqual({ q1: 'B' });
    expect(tela.rascunhoSalvo()).toBeFalse();
    encerrar();
  }));

  it('ignora a resposta atrasada do simulado anterior', fakeAsync(() => {
    abrir({ q1: 'A', q2: 'B' });
    tela.finalizar();
    const envio = http.expectOne(api + 's1/finalizar');
    rota.next(convertToParamMap({ id: 's2' }));
    http.expectOne(api + 's2').flush(simulado('s2'));
    envio.flush(simulado('s1', {}, null, true));
    expect(tela.simulado()?.id).toBe('s2');
    expect(tela.enviando()).toBeFalse();
    encerrar();
  }));

  it('não conta nem envia se o simulado chega depois de sair da tela', fakeAsync(() => {
    entrar();
    const carga = http.expectOne(api + 's1');
    fixture.destroy();
    if (!carga.cancelled) carga.flush(simulado('s1', { q1: 'A' }, 30));
    encerrar();
  }));

  it('não puxa o aluno de volta se o refazer termina depois de sair da tela', fakeAsync(() => {
    const navegar = spyOn(TestBed.inject(Router), 'navigate');
    entrar();
    http.expectOne(api + 's1').flush(simulado('s1', {}, null, true));
    tela.refazer();
    fixture.destroy();
    http.expectOne(api + 's1/refazer').flush(simulado('s2'));
    expect(navegar).not.toHaveBeenCalled();
    encerrar();
  }));

  it('distingue falha de rede de simulado inexistente', () => {
    entrar();
    cair('s1');
    expect(tela.erro()).toContain('Confira sua conexão');
    rota.next(convertToParamMap({ id: 's2' }));
    http.expectOne(api + 's2').flush({}, { status: 404, statusText: 'Not Found' });
    expect(tela.erro()).toBe('Simulado não encontrado.');
    http.verify();
  });

  it('salva na hora quando a página vai para segundo plano', fakeAsync(() => {
    abrir();
    tela.marcar('q1', 'A');
    const visivel = spyOnProperty(document, 'visibilityState').and.returnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectNone(api + 's1/respostas');
    visivel.and.returnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    const pedido = salvas();
    expect(pedido.request.keepalive).toBeTrue();
    pedido.flush(salvo());
    encerrar();
  }));
});
