import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { ProgressoComponent } from './progresso.component';
import { ProgressoSemanaComponent } from 'src/app/shared/components/progresso-semana/progresso-semana.component';
import { MetaSemanal, Progresso, SequenciaEstudo } from 'src/app/interfaces/progresso';

describe('ProgressoComponent', () => {
  const api = environment.ApiUrl + '/progresso';
  const meta: MetaSemanal = { questoes: 30, definida: false, feitas: 12, semanaInicio: '2026-12-14', semanaFim: '2026-12-20' };
  const progresso: Progresso = {
    sequencia: { atual: 2, melhor: 5, estudouHoje: false, ultimoDia: '2026-12-15' },
    meta,
    conquistasDesbloqueadas: 1,
    conquistasTotal: 12,
    novasConquistas: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProgressoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('carrega o progresso, depois as conquistas, e mostra bloqueadas sem depender da cor', () => {
    const fixture = TestBed.createComponent(ProgressoComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api).flush(progresso);
    http.expectOne(api + '/conquistas').flush([
      { codigo: 'PRIMEIRA_QUESTAO', titulo: 'Primeira questão', descricao: 'd', icone: 'flag', desbloqueadaEm: '2026-12-15T13:00:00Z' },
      { codigo: 'CEM_QUESTOES', titulo: 'Cem questões', descricao: 'd', icone: 'school', desbloqueadaEm: null },
    ]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Desbloqueada em 15/12/2026');
    expect(texto).toContain('Bloqueada');
    http.verify();
  });

  it('valida a meta antes de enviar e atualiza a barra com a resposta', () => {
    const component = TestBed.createComponent(ProgressoComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api).flush(progresso);
    http.expectOne(api + '/conquistas').flush([]);

    component.novaMeta = 2;
    component.salvarMeta();
    http.expectNone(api + '/meta');
    expect(component.erroMeta()).toContain('5 a 1000');

    component.novaMeta = 50;
    component.salvarMeta();
    const envio = http.expectOne(api + '/meta');
    expect(envio.request.method).toBe('PUT');
    expect(envio.request.body).toEqual({ questoes: 50 });
    envio.flush({ ...meta, questoes: 50, definida: true });
    expect(component.progresso()?.meta.questoes).toBe(50);
    http.verify();
  });
});

describe('ProgressoSemanaComponent', () => {
  function criar(feitas: number, sequencia: SequenciaEstudo = { atual: 0, melhor: 0, estudouHoje: false, ultimoDia: null }) {
    const fixture = TestBed.createComponent(ProgressoSemanaComponent);
    fixture.componentRef.setInput('meta', { questoes: 30, definida: true, feitas, semanaInicio: '', semanaFim: '' });
    fixture.componentRef.setInput('sequencia', sequencia);
    return fixture.componentInstance;
  }

  it('limita a barra a 100% e avisa quando a meta foi batida', () => {
    expect(criar(15).percentual()).toBe(50);
    expect(criar(15).batida()).toBeFalse();
    expect(criar(45).percentual()).toBe(100);
    expect(criar(45).batida()).toBeTrue();
  });

  it('lembra de estudar hoje enquanto a sequência ainda vale', () => {
    expect(criar(0, { atual: 3, melhor: 3, estudouHoje: false, ultimoDia: '2026-12-15' }).textoSequencia())
      .toContain('não perder');
    expect(criar(0, { atual: 3, melhor: 3, estudouHoje: true, ultimoDia: '2026-12-16' }).textoSequencia())
      .toContain('já estudou');
  });
});
