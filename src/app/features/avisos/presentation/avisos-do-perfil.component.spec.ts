import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from 'src/environments/environment';
import { InscricaoDoNavegador, PreferenciaDeAviso, chaveEmBytes } from '../domain/avisos';
import { PushNavegador } from '../infrastructure/push.navegador';
import { AvisosDoPerfilComponent } from './avisos-do-perfil.component';

const API = `${environment.ApiUrl}/notificacoes`;

const PREFERENCIAS: PreferenciaDeAviso[] = [
  { categoria: 'PROVA_PRAZO', rotulo: 'Último dia de prova da turma', ligada: true, opcional: false, celular: true },
  { categoria: 'DUELO_CONVITE', rotulo: 'Convite para duelo ao vivo', ligada: true, opcional: true, celular: true },
  { categoria: 'AMIGO_SUPEROU_PROVA', rotulo: 'Amigo passou você numa prova', ligada: true, opcional: true, celular: false },
];

const INSCRICAO: InscricaoDoNavegador = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  keys: { p256dh: 'BCVx', auth: 'BTBZ' },
};

describe('AvisosDoPerfilComponent', () => {
  let fixture: ComponentFixture<AvisosDoPerfilComponent>;
  let http: HttpTestingController;
  let navegador: jasmine.SpyObj<PushNavegador>;

  function criar(suportado = true, atual: InscricaoDoNavegador | null = null) {
    navegador = jasmine.createSpyObj<PushNavegador>('PushNavegador', ['suportado', 'permissao', 'atual', 'inscrever', 'cancelar']);
    navegador.suportado.and.returnValue(suportado);
    navegador.permissao.and.returnValue('default');
    navegador.atual.and.resolveTo(atual);
    TestBed.configureTestingModule({
      imports: [AvisosDoPerfilComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: PushNavegador, useValue: navegador }],
    });
    fixture = TestBed.createComponent(AvisosDoPerfilComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${API}/preferencias`).flush(PREFERENCIAS);
  }

  async function estabilizar() {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function texto(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  function botao(rotulo: string): HTMLButtonElement {
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find(b => b.textContent?.includes(rotulo)) as HTMLButtonElement;
  }

  function caixas(): HTMLInputElement[] {
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
  }

  afterEach(() => http.verify());

  it('lista as categorias e não deixa desligar as obrigatórias', async () => {
    criar(false);
    await estabilizar();

    expect(caixas().map(c => c.checked)).toEqual([true, true, true]);
    expect(caixas()[0].disabled).toBeTrue();
    expect(texto()).toContain('sempre');
    expect(texto()).toContain('não oferece notificações no celular');

    caixas()[2].dispatchEvent(new Event('change'));
    const pedido = http.expectOne({ method: 'PUT', url: `${API}/preferencias/AMIGO_SUPEROU_PROVA` });
    expect(pedido.request.body).toEqual({ ligada: false });
    pedido.flush(PREFERENCIAS.map(p => (p.categoria === 'AMIGO_SUPEROU_PROVA' ? { ...p, ligada: false } : p)));
    await estabilizar();
    expect(caixas()[2].checked).toBeFalse();
  });

  it('ativa o celular com a chave do servidor e envia a inscrição', async () => {
    criar();
    http.expectOne(`${API}/push/chave`).flush({ chave: 'BPchave' });
    await estabilizar();
    expect(texto()).toContain('Receba último dia de prova da turma e convite para duelo ao vivo');
    navegador.inscrever.and.resolveTo(INSCRICAO);

    botao('Ativar neste aparelho').click();
    await fixture.whenStable();
    expect(navegador.inscrever).toHaveBeenCalledWith('BPchave');
    const pedido = http.expectOne({ method: 'POST', url: `${API}/push/inscricoes` });
    expect(pedido.request.body).toEqual(INSCRICAO);
    pedido.flush(null);
    await estabilizar();
    expect(texto()).toContain('Este aparelho recebe');

    navegador.cancelar.and.resolveTo(INSCRICAO.endpoint);
    botao('Desligar neste aparelho').click();
    await fixture.whenStable();
    http.expectOne({ method: 'POST', url: `${API}/push/inscricoes/cancelar` }).flush(null);
    await estabilizar();
    expect(texto()).toContain('Notificações desligadas neste aparelho.');
  });

  it('aparelho já inscrito reenvia a inscrição e permissão negada explica como liberar', async () => {
    criar(true, INSCRICAO);
    http.expectOne(`${API}/push/chave`).flush({ chave: 'BPchave' });
    await estabilizar();
    http.expectOne({ method: 'POST', url: `${API}/push/inscricoes` }).flush(null);
    expect(texto()).toContain('Este aparelho recebe');

    TestBed.resetTestingModule();
    criar();
    navegador.permissao.and.returnValue('denied');
    http.expectOne(`${API}/push/chave`).flush({ chave: 'BPchave' });
    await estabilizar();
    expect(texto()).toContain('Libere nas configurações do site');
  });

  it('servidor sem chave não oferece o celular', async () => {
    criar();
    http.expectOne(`${API}/push/chave`).flush({ chave: null });
    await estabilizar();
    expect(botao('Ativar neste aparelho')).toBeUndefined();
    expect(texto()).toContain('Os avisos continuam no sino');
  });

  it('converte a chave base64url em bytes', () => {
    expect([...chaveEmBytes('AQID_w')]).toEqual([1, 2, 3, 255]);
  });
});
