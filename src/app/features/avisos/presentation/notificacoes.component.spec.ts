import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { CaixaFachada } from '../application/caixa.fachada';
import { NotificacoesComponent } from './notificacoes.component';

const API = `${environment.ApiUrl}/notificacoes`;

describe('NotificacoesComponent', () => {
  let fixture: ComponentFixture<NotificacoesComponent>;
  let http: HttpTestingController;
  const tela = () => fixture.nativeElement as HTMLElement;
  const itens = () => tela().querySelectorAll<HTMLButtonElement>('.item');
  const botao = (rotulo: string) => [...tela().querySelectorAll('button')].find(b => b.textContent?.includes(rotulo))!;
  const nova = (id: number, lida: boolean) =>
    ({ id, tipo: 'PROVA_PUBLICADA', titulo: `Aviso ${id}`, mensagem: 'm', link: null, criadaEm: new Date().toISOString(), lida });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NotificacoesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.inject(CaixaFachada).naoLidas.set(2);
    fixture = TestBed.createComponent(NotificacoesComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });
  afterEach(() => http.verify());

  it('filtra as não lidas e marca uma e depois todas como lidas', () => {
    http.expectOne(r => r.url === API).flush([nova(1, false), nova(2, false), nova(3, true)]);
    fixture.detectChanges();
    expect(tela().querySelector('h2')?.textContent).toBe('Hoje');
    expect(itens().length).toBe(3);

    botao('Não lidas').click();
    fixture.detectChanges();
    expect(itens().length).toBe(2);
    itens()[0].click();
    http.expectOne(`${API}/1/lida`).flush(null);
    fixture.detectChanges();
    expect(itens().length).toBe(1);
    expect(botao('Não lidas').textContent).toContain('(1)');

    botao('Marcar todas').click();
    http.expectOne(`${API}/lidas`).flush(null);
    fixture.detectChanges();
    expect(tela().textContent).toContain('Você está em dia');
  });

  it('oferece tentar de novo quando a lista falha', () => {
    http.expectOne(r => r.url === API).flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    botao('Tentar novamente').click();
    http.expectOne(r => r.url === API).flush([]);
    fixture.detectChanges();
    expect(tela().textContent).toContain('Nenhuma notificação por enquanto');
  });
});
