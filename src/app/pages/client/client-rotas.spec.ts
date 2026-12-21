import { CommonModule } from '@angular/common';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from 'src/environments/environment';
import { routes } from 'src/app/app-routing.module';
import { TentativaCliente } from 'src/app/features/prova/infrastructure/tentativa.cliente';
import { AuthInterceptor } from 'src/app/service/auth/auth.interceptor';
import { NotificationService } from 'src/app/service/notification.service';

const api = environment.ApiUrl;

describe('Rotas de turmas e prova com a guarda e o interceptor reais', () => {
  let router: Router;
  let http: HttpTestingController;
  let avisos: jasmine.SpyObj<NotificationService>;

  async function navegar(url: string, logado = true, segundos = 3600) {
    // Token sem assinatura válida. Serve só para o cliente ler o perfil.
    const dados = { sub: '20260001', role: 'STUDENT', exp: Math.floor(Date.now() / 1000) + segundos };
    if (logado) sessionStorage.setItem('token', 'h.' + btoa(JSON.stringify(dados)) + '.s');
    avisos = jasmine.createSpyObj('NotificationService', ['error', 'success']);
    TestBed.configureTestingModule({
      imports: [CommonModule],
      providers: [
        provideRouter(routes), provideNoopAnimations(),
        provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: NotificationService, useValue: avisos },
      ],
    });
    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
    await (await RouterTestingHarness.create()).navigateByUrl(url);
    await passo();
    return router.url;
  }
  const passo = () => new Promise(r => setTimeout(r));
  const sair = () => { sessionStorage.removeItem('token'); sessionStorage.removeItem('refreshToken'); };
  beforeEach(sair);
  afterEach(sair);

  it('visitante não abre turmas nem prova', async () => {
    expect(await navegar('/client/turmas', false)).toBe('/');
    TestBed.resetTestingModule();
    expect(await navegar('/client/provas/responder/p1', false)).toBe('/');
    expect(http.match(r => r.url.includes('/prova/') || r.url.includes('/turmas'))).toEqual([]);
  });

  it('aluno abre as duas telas nos endereços atuais', async () => {
    expect(await navegar('/client/turmas')).toBe('/client/turmas');
    http.expectOne(api + '/turmas/minhas');
    await router.navigateByUrl('/client/provas/responder/p1');
    await passo();
    http.expectOne(api + '/prova/p1/questoes/aluno');
  });

  it('403 avisa sem encerrar a sessão. 401 leva ao login', async () => {
    await navegar('/client/turmas');
    http.expectOne(api + '/turmas/minhas').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(avisos.error).toHaveBeenCalledOnceWith('Seu perfil não permite esta ação.');
    expect(router.url).toBe('/client/turmas');
    await router.navigateByUrl('/client/provas/responder/p1');
    await passo();
    http.expectOne(api + '/prova/p1/questoes/aluno').flush(null, { status: 401, statusText: 'Unauthorized' });
    await passo();
    await passo();
    expect(router.url).toBe('/login');
    expect(sessionStorage.getItem('token')).toBeNull();
  });

  it('avisa uma vez sobre a rede enquanto o rascunho é repetido', async () => {
    await navegar('/client/turmas');
    const cliente = TestBed.inject(TentativaCliente);
    for (const repetindo of [false, true, true]) {
      cliente.salvarRascunho('p1', { q1: 'A' }, repetindo).subscribe({ error: () => undefined });
      await passo();
      http.expectOne(api + '/prova/p1/tentativa/respostas').error(new ProgressEvent('error'));
    }
    expect(avisos.error).toHaveBeenCalledTimes(1);
  });

  it('queda de rede na renovação não encerra a sessão com o token válido. Recusa encerra', async () => {
    sessionStorage.setItem('refreshToken', 'r1');
    await navegar('/client/turmas', true, 60);
    http.expectOne(api + '/login/refresh').error(new ProgressEvent('error'));
    await passo();
    http.expectOne(api + '/turmas/minhas').flush({ turmas: [], provas: [] });
    expect(router.url).toBe('/client/turmas');
    expect(sessionStorage.getItem('token')).not.toBeNull();

    await router.navigateByUrl('/client/provas/responder/p1');
    await passo();
    http.expectOne(api + '/login/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    await passo();
    await passo();
    http.expectNone(api + '/prova/p1/questoes/aluno');
    expect(router.url).toBe('/login');
    expect(sessionStorage.getItem('token')).toBeNull();
  });
});
