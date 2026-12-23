import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { MeuPlano } from '../domain/plano';
import { MeuPlanoComponent } from './meu-plano.component';

const plano: MeuPlano = {
  publico: 'ALUNO', observacao: true, segmentos: [{ id: 1, nome: 'Medicina' }],
  instituicao: { id: 3, nome: 'Hospital Escola', vigente: true, fim: '2027-03-01T03:00:00Z' },
  concessoes: [
    { id: 2, nomePlano: 'Piloto', tipo: 'MANUAL', situacao: 'VIGENTE', inicio: '2026-12-21T12:00:00Z', fim: '2027-01-21T03:00:00Z' },
    { id: 1, nomePlano: 'Antigo', tipo: 'MANUAL', situacao: 'REVOGADA', inicio: '2026-11-01T12:00:00Z', fim: '2026-12-01T03:00:00Z' },
  ],
  recursos: [
    { recurso: 'SIMULADO', rotulo: 'Simulados criados', janela: 'MES', modo: 'LIMITADO', limite: 4, consumo: 5,
      renovaEm: '2027-01-01T03:00:00Z', excedido: true, origem: { nome: 'Gratuito', tipo: 'GRATUITO', fim: null } },
    { recurso: 'QUIZ', rotulo: 'Questões respondidas no quiz', janela: 'DIA', modo: 'LIVRE', limite: null, consumo: 30,
      renovaEm: '2026-12-22T03:00:00Z', excedido: false, origem: { nome: 'Piloto', tipo: 'MANUAL', fim: '2027-01-21T03:00:00Z' } },
    { recurso: 'REVISAO', rotulo: 'Questões revisadas', janela: 'DIA', modo: 'LIVRE', limite: null, consumo: 2,
      renovaEm: '2026-12-22T03:00:00Z', excedido: false, origem: { nome: 'Turma 5', tipo: 'GRUPO', fim: '2027-02-01T03:00:00Z' } },
  ],
};

describe('MeuPlanoComponent', () => {
  let fixture: ComponentFixture<MeuPlanoComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MeuPlanoComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    fixture = TestBed.createComponent(MeuPlanoComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
  });

  afterEach(() => {
    http.match(environment.ApiUrl + '/acessos/me/grupo').forEach(r => r.flush(null, { status: 204, statusText: 'Sem grupo' }));
    http.verify();
  });

  it('mostra os planos vigentes, os segmentos e o uso', () => {
    http.expectOne(environment.ApiUrl + '/acessos/me').flush(plano);
    fixture.detectChanges();
    expect([...tela.querySelectorAll('li')].map(l => l.textContent)).toEqual(['Gratuito', 'Piloto, até 20/01/2027',
      'Turma 5, pelo seu grupo, até 31/01/2027', 'Vaga em Hospital Escola, sem limite até 28/02/2027']);
    expect(tela.textContent).toContain('Medicina');
    expect(tela.textContent).toContain('5 · Até 4 por mês');
    expect(tela.textContent).toContain('30 · Sem limite');
    expect(tela.querySelectorAll('[role=progressbar]').length).toBe(1);
    expect(tela.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('100');
    expect(tela.textContent).toContain('nada é bloqueado');
  });

  it('permite tentar de novo após uma falha', () => {
    http.expectOne(environment.ApiUrl + '/acessos/me').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    (tela.querySelector('button') as HTMLButtonElement).click();
    http.expectOne(environment.ApiUrl + '/acessos/me').flush(plano);
    fixture.detectChanges();
    expect(tela.querySelector('[role=alert]')).toBeNull();
  });
});
