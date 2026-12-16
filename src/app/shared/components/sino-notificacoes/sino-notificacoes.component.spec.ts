import { TestBed, discardPeriodicTasks, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { INTERVALO_POLLING_MS, SinoNotificacoesComponent, haQuantoTempo } from './sino-notificacoes.component';

describe('SinoNotificacoesComponent', () => {
  const api = environment.ApiUrl + '/notificacoes';
  const contagem = api + '/nao-lidas/contagem';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SinoNotificacoesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  it('consulta a contagem por polling', fakeAsync(() => {
    const component = TestBed.createComponent(SinoNotificacoesComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    tick();
    http.expectOne(contagem).flush({ naoLidas: 2 });
    expect(component.naoLidas()).toBe(2);
    expect(component.rotulo).toBe('Notificações, 2 novas');

    tick(INTERVALO_POLLING_MS);
    http.expectOne(contagem).flush({ naoLidas: 0 });
    expect(component.rotulo).toBe('Notificações, nenhuma nova');
    discardPeriodicTasks();
    http.verify();
  }));

  it('marca como lida ao abrir a notificação', fakeAsync(() => {
    const component = TestBed.createComponent(SinoNotificacoesComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    tick();
    http.expectOne(contagem).flush({ naoLidas: 1 });

    component.abrir();
    http.expectOne(r => r.url === api).flush([
      { id: 7, tipo: 'PROVA_PUBLICADA', titulo: 'Nova prova', mensagem: 'm', link: null, criadaEm: new Date().toISOString(), lida: false },
    ]);
    component.abrirNotificacao(component.notificacoes()![0]);
    http.expectOne(api + '/7/lida').flush(null);

    expect(component.naoLidas()).toBe(0);
    expect(component.notificacoes()![0].lida).toBeTrue();
    discardPeriodicTasks();
    http.verify();
  }));

  it('descreve há quanto tempo', () => {
    const agora = new Date('2026-12-16T12:00:00Z');
    expect(haQuantoTempo('2026-12-16T11:59:40Z', agora)).toBe('agora');
    expect(haQuantoTempo('2026-12-16T11:55:00Z', agora)).toBe('há 5 min');
    expect(haQuantoTempo('2026-12-16T09:00:00Z', agora)).toBe('há 3 h');
    expect(haQuantoTempo('2026-12-14T12:00:00Z', agora)).toBe('há 2 dias');
  });
});
