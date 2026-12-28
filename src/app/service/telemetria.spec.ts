import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from 'src/environments/environment';
import { enviarSinais, telemetria } from './telemetria';

describe('Etapas da telemetria neste aplicativo', () => {
  const api = environment.ApiUrl;
  let envio: jasmine.Spy;

  beforeEach(() => {
    envio = spyOn(window, 'fetch').and.resolveTo(new Response());
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([telemetria])), provideHttpClientTesting()],
    });
  });

  function sinais(metodo: string, rota: string, resposta: object = {}) {
    enviarSinais();
    envio.calls.reset();
    TestBed.inject(HttpClient).request(metodo, api + rota).subscribe();
    TestBed.inject(HttpTestingController).expectOne(api + rota).flush(resposta);
    enviarSinais();
    return envio.calls.allArgs().flatMap(([, opcoes]) => JSON.parse(opcoes.body).eventos)
      .map(s => { expect(s.app).toBe('ALUNO'); return s.etapa + ' ' + s.estado; });
  }

  it('identifica as jornadas acompanhadas na Central de Operação', () => {
    expect(sinais('POST', '/login')).toContain('LOGIN INICIO');
    expect(sinais('POST', '/prova/p1/iniciar')).toContain('INICIO INICIO');
    expect(sinais('PUT', '/prova/p1/tentativa/respostas')).toContain('SALVAMENTO INICIO');
    expect(sinais('POST', '/prova/p1/responder')).toContain('ENVIO INICIO');
    expect(sinais('GET', '/prova/p1/resultado')).toContain('RESULTADO INICIO');
    expect(sinais('GET', '/turmas/minhas')).toContain('REQUISICAO INICIO');
  });

  it('confirma a retomada só com rascunho salvo e o resultado só com gabarito liberado', () => {
    expect(sinais('GET', '/prova/p1/questoes/aluno', { tentativa: { rascunhoSalvoEm: '2026-12-21T10:00:00Z' } }))
      .toContain('RETOMADA SUCESSO');
    expect(sinais('GET', '/prova/p1/questoes/aluno', { tentativa: { rascunhoSalvoEm: null } }).join()).not.toContain('RETOMADA');
    expect(sinais('GET', '/prova/p1/resultado', { gabaritoDisponivel: false })).toContain('RESULTADO REJEICAO');
    expect(sinais('POST', '/prova/p1/responder', { gabaritoDisponivel: true })).toContain('RESULTADO SUCESSO');
  });
});
