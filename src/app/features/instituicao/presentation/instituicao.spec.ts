import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ConviteAberto, EMAIL_DO_CONVITE, Minha } from '../domain/instituicao';
import { ConviteComponent } from './convite.component';
import { InstituicaoDaContaComponent } from './instituicao-da-conta.component';

const API = environment.ApiUrl + '/convites';

async function estabilizar(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function botao(tela: HTMLElement, texto: string) {
  return [...tela.querySelectorAll('button')].find(b => b.textContent?.trim() === texto) as HTMLButtonElement;
}

describe('InstituicaoDaContaComponent', () => {
  let fixture: ComponentFixture<InstituicaoDaContaComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InstituicaoDaContaComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(InstituicaoDaContaComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  it('aceita o convite recebido e mostra a instituição', async () => {
    const minha: Minha = { participacao: null, convites: [{ id: 4, instituicao: 'Hospital Escola', papel: 'ALUNO', expiraEm: '2026-12-29T12:00:00Z' }] };
    http.expectOne(API).flush(minha);
    await estabilizar(fixture);
    expect(tela.textContent).toContain('Hospital Escola convidou você para participar como aluno.');
    expect(tela.textContent).toContain('29/12/2026');
    botao(tela, 'Aceitar').click();
    http.expectOne({ method: 'POST', url: API + '/4/aceitar' }).flush({
      participacao: { instituicao: 3, nome: 'Hospital Escola', papel: 'ALUNO', desde: '2026-12-22T12:00:00Z', acessoAte: '2027-01-20' }, convites: [],
    });
    await estabilizar(fixture);
    expect(tela.querySelector('[role=status]')?.textContent).toContain('Você agora participa de Hospital Escola.');
    expect(tela.textContent).toContain('Você participa de Hospital Escola como aluno desde 22/12/2026.');
    expect(tela.textContent).toContain('Sua vaga libera o banco de questões do contrato, sem limite, até 20/01/2027.');
  });

  it('mostra o motivo quando o convite não pode mais ser aceito', async () => {
    http.expectOne(API).flush({ participacao: null, convites: [{ id: 4, instituicao: 'Hospital Escola', papel: 'ALUNO', expiraEm: '2026-12-29T12:00:00Z' }] });
    await estabilizar(fixture);
    botao(tela, 'Aceitar').click();
    http.expectOne(API + '/4/aceitar').flush({ message: 'A instituição está sem contrato vigente. Fale com a gestão dela.' },
      { status: 409, statusText: 'Conflict' });
    http.expectOne(API).flush({ participacao: null, convites: [{ id: 4, instituicao: 'Hospital Escola', papel: 'ALUNO', expiraEm: '2026-12-29T12:00:00Z' }] });
    await estabilizar(fixture);
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('sem contrato vigente');
  });

  it('sai da instituição só depois de confirmar', async () => {
    http.expectOne(API).flush({ participacao: { instituicao: 3, nome: 'Hospital Escola', papel: 'ALUNO', desde: '2026-12-02T12:00:00Z', acessoAte: null }, convites: [] });
    await estabilizar(fixture);
    expect(tela.textContent).toContain('sem contrato vigente: por enquanto, a vaga não libera o banco de questões.');
    botao(tela, 'Sair da instituição').click();
    await estabilizar(fixture);
    expect(tela.textContent).toContain('Ao sair, você libera a vaga.');
    botao(tela, 'Sair').click();
    http.expectOne({ method: 'POST', url: API + '/sair' }).flush({ participacao: null, convites: [] });
    await estabilizar(fixture);
    expect(tela.textContent).toContain('Você saiu da instituição.');
  });

  it('não aparece sem convite, sem instituição ou se a consulta falhar', async () => {
    http.expectOne(API).flush(null, { status: 500, statusText: 'Erro' });
    await estabilizar(fixture);
    expect(tela.querySelector('section')).toBeNull();
  });
});

describe('ConviteComponent', () => {
  const endereco = location.pathname + location.search;
  const convite: ConviteAberto = {
    instituicao: 'Hospital Escola', papel: 'ALUNO', email: 'ana@hospital.org', estado: 'PENDENTE', expiraEm: '2026-12-29T12:00:00Z',
  };
  let http: HttpTestingController;

  function abrir(hash: string) {
    history.replaceState(null, '', endereco + hash);
    TestBed.configureTestingModule({ imports: [ConviteComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const fixture = TestBed.createComponent(ConviteComponent);
    http = TestBed.inject(HttpTestingController);
    return fixture;
  }

  afterEach(() => {
    http.verify();
    history.replaceState(null, '', endereco);
    sessionStorage.removeItem(EMAIL_DO_CONVITE);
  });

  it('tira o token do endereço e leva o e-mail do convite ao cadastro', async () => {
    const fixture = abrir('#token=abc_123');
    expect(location.hash).toBe('');
    const pedido = http.expectOne({ method: 'POST', url: API + '/abrir' });
    expect(pedido.request.body).toEqual({ token: 'abc_123' });
    pedido.flush(convite);
    await estabilizar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelector('h1')?.textContent).toContain('Convite de Hospital Escola');
    expect(tela.textContent).toContain('ana@hospital.org');
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    botao(tela, 'Criar conta').click();
    expect(sessionStorage.getItem(EMAIL_DO_CONVITE)).toBe('ana@hospital.org');
    expect(navegar).toHaveBeenCalledWith(['/cadastro']);
  });

  it('convite recusado ou de professor não oferece o cadastro', async () => {
    let fixture = abrir('#token=velho');
    http.expectOne(API + '/abrir').flush({ ...convite, estado: 'RECUSADO' });
    await estabilizar(fixture);
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('Convite recusado');
    http.verify();
    TestBed.resetTestingModule();
    fixture = abrir('#token=prof');
    http.expectOne(API + '/abrir').flush({ ...convite, papel: 'PROFESSOR' });
    await estabilizar(fixture);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('painel do professor');
    expect(botao(fixture.nativeElement, 'Criar conta')).toBeUndefined();
  });

  it('link sem convite avisa', async () => {
    const fixture = abrir('#token=nada');
    http.expectOne(API + '/abrir').flush(null, { status: 404, statusText: 'Not Found' });
    await estabilizar(fixture);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role=alert]')?.textContent).toContain('Convite não encontrado.');
  });
});
