import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { SimuladosComponent } from './simulados.component';

const api = environment.ApiUrl + '/simulado';

describe('SimuladosComponent', () => {
  let fixture: ComponentFixture<SimuladosComponent>;
  let http: HttpTestingController;

  const opcoes = (extra = {}) => ({
    questoesNoBanco: 3, questoesDisponiveis: 3, disciplinas: [{ nome: 'Clínica', questoes: 2 }, { nome: 'Cirurgia', questoes: 1 }],
    especialidades: [{ nome: 'Cardiologia', questoes: 2 }], assuntos: [], bancas: [{ nome: 'USP', questoes: 3 }],
    anos: [{ nome: '2025', questoes: 3 }], situacoes: [{ nome: 'NAO_RESPONDIDAS', questoes: 3 }], ...extra,
  });
  const pedido = () => http.expectOne(r => r.url === api + '/opcoes');
  const texto = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
  const seletor = (rotulo: string) => [...(fixture.nativeElement as HTMLElement).querySelectorAll('label')]
    .find(l => l.textContent!.trim().startsWith(rotulo))!.querySelector('select')!;
  function escolher(nome: string, rotulo: string) {
    const campo = seletor(nome);
    campo.selectedIndex = [...campo.options].findIndex(o => o.text.trim().startsWith(rotulo));
    campo.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }
  async function mostrar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [SimuladosComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SimuladosComponent);
    http.expectOne(api).flush([
      { id: 's1', filtros: ['Clínica', 'Erradas'], questoes: 5, iniciadoEm: '2026-12-21T10:00:00Z', finalizado: false },
      { id: 's2', filtros: [], questoes: 9, iniciadoEm: '2026-12-21T10:00:00Z', finalizado: false },
    ]);
    pedido().flush(opcoes());
    await mostrar();
  });
  afterEach(() => http.verify());

  it('envia os filtros escolhidos e nomeia os simulados pelo recorte', async () => {
    expect(texto()).toContain('Clínica · Erradas · 5 questões');
    expect(texto()).toContain('Banco inteiro · 9 questões');
    escolher('Área', 'Clínica');
    pedido().flush(opcoes());
    await mostrar();
    escolher('Situação', 'Não respondidas (3)');
    const consulta = pedido();
    expect(consulta.request.params.toString()).toBe('disciplina=Cl%C3%ADnica&situacao=NAO_RESPONDIDAS');
    consulta.flush(opcoes({ questoesDisponiveis: 2 }));
    await mostrar();
    expect(texto()).toContain('2 questões disponíveis.');
    expect([...seletor('Questões').options].map(o => o.text.trim())).toEqual(['Todas (2)']);

    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture.nativeElement.querySelector('button[type=submit]').click();
    const criar = http.expectOne({ method: 'POST', url: api });
    expect(criar.request.body).toEqual({ disciplina: 'Clínica', especialidade: null, assunto: null, banca: null, ano: null,
      situacao: 'NAO_RESPONDIDAS', quantidade: 2, duracaoMinutos: 10 });
    criar.flush({ id: 'novo' });
    expect(navegar).toHaveBeenCalledWith(['/client/simulados', 'novo']);
  });

  it('trocar a área desfaz a especialidade e só a última consulta vale', async () => {
    escolher('Especialidade', 'Cardiologia');
    const antiga = pedido();
    escolher('Área', 'Cirurgia');
    expect(antiga.cancelled).toBeTrue();
    const atual = pedido();
    expect(atual.request.params.toString()).toBe('disciplina=Cirurgia');
    atual.flush(opcoes());
  });

  it('mantém a escolha visível sem questões e permite limpar', async () => {
    escolher('Ano', '2025');
    pedido().flush(opcoes({ questoesDisponiveis: 0, anos: [] }));
    await mostrar();
    expect(seletor('Ano').selectedOptions[0].text).toContain('2025 (0)');
    expect(texto()).toContain('Nenhuma questão com esses filtros.');
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBeTrue();
    [...fixture.nativeElement.querySelectorAll('button')].find((b: HTMLElement) => b.textContent!.includes('Limpar filtros')).click();
    const consulta = pedido();
    expect(consulta.request.params.keys()).toEqual([]);
    consulta.flush(opcoes());
  });

  it('mostra os filtros ativos e remove um por vez', async () => {
    escolher('Ano', '2025');
    pedido().flush(opcoes());
    await mostrar();
    escolher('Banca', 'USP');
    pedido().flush(opcoes());
    await mostrar();
    const remover = (rotulo: string) => (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>(`[aria-label="Remover filtro ${rotulo}"]`)!;
    expect(remover('Banca: USP')).not.toBeNull();
    remover('Ano: 2025').click();
    const consulta = pedido();
    expect(consulta.request.params.toString()).toBe('banca=USP');
    consulta.flush(opcoes());
  });

  it('lista longa ganha campo com busca', async () => {
    const especialidades = Array.from({ length: 9 }, (_, i) => ({ nome: 'Especialidade ' + i, questoes: 1 }));
    escolher('Ano', '2025');
    pedido().flush(opcoes({ especialidades }));
    await mostrar();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-campo-com-busca')!.textContent).toContain('Especialidade');
  });
});
