import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { CriarProvaComponent } from './criar-prova.component';

const API = environment.ApiUrl;
const opcoes = {
  questoesNoBanco: 2, questoesDisponiveis: 2, disciplinas: [{ nome: 'Clínica médica', questoes: 2 }],
  especialidades: [], assuntos: [], bancas: [{ nome: 'PSU-MG', questoes: 2 }], anos: [{ nome: '2025', questoes: 2 }],
  situacoes: [],
};
const questao = (id: string, enunciado: string) => ({
  id, enunciado, alternativas: ['a', 'b', 'c', 'd', 'e'], banca: 'PSU-MG', ano: 2025, disciplina: 'Clínica médica',
  especialidade: 'Cardiologia', assunto: null,
});

describe('CriarProvaComponent', () => {
  let fixture: ComponentFixture<CriarProvaComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;
  let componente: CriarProvaComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CriarProvaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(CriarProvaComponent);
    componente = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const botao = (texto: string) =>
    [...tela.querySelectorAll('button')].find(b => b.textContent?.trim() === texto) as HTMLButtonElement;

  async function irParaQuestoes() {
    componente.informacoesForm.patchValue({ titulo: 'Desafio de cardio', disciplina: 'Clínica médica' });
    componente.proximoStep();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function abrirBanco() {
    botao('Escolher do banco').click();
    http.expectOne(r => r.url === `${API}/prova/banco` && r.params.get('pagina') === '0').flush({
      total: 2, pagina: 0, tamanho: 20, itens: [questao('q1', 'Infarto agudo'), questao('q2', 'Asma grave')], opcoes,
    });
    fixture.detectChanges();
  }

  it('troca a questão vazia pela do banco e envia só o identificador', async () => {
    await irParaQuestoes();
    await abrirBanco();
    expect(tela.textContent).toContain('2 questões encontradas');

    botao('Adicionar').click();
    fixture.detectChanges();
    expect(componente.questoesArray.length).toBe(1);
    expect(tela.querySelector('.question-card--banco')?.textContent).toContain('Infarto agudo');
    expect(botao('Adicionada').disabled).toBeTrue();

    componente.salvarRascunho();
    const pedido = http.expectOne({ method: 'POST', url: `${API}/prova` });
    expect(pedido.request.body.questoes).toEqual([jasmine.objectContaining({ bancoId: 'q1', correctAnswer: null })]);
    expect(pedido.request.body.visibilidade).toBe('AMIGOS');
    pedido.flush({});
  });

  it('o filtro da banca consulta de novo desde a primeira página', async () => {
    await irParaQuestoes();
    await abrirBanco();
    const banca = [...tela.querySelectorAll('label')].find(l => l.textContent?.includes('Banca'))!
      .querySelector('select') as HTMLSelectElement;
    banca.value = 'PSU-MG';
    banca.dispatchEvent(new Event('change'));
    const pedido = http.expectOne(r => r.url === `${API}/prova/banco`);
    expect(pedido.request.params.get('banca')).toBe('PSU-MG');
    expect(pedido.request.params.get('pagina')).toBe('0');
    pedido.flush({ total: 0, pagina: 0, tamanho: 20, itens: [], opcoes });
    fixture.detectChanges();
    expect(botao('Limpar filtros')).toBeTruthy();
  });

  it('o desafio público exige só questões do banco, tempo e encerramento, com modo prova', async () => {
    await irParaQuestoes();
    componente.questoesArray[0].patchValue({
      statement: 'Digitada', alternativeA: 'a', alternativeB: 'b', alternativeC: 'c', alternativeD: 'd',
      alternativeE: 'e', correctAnswer: 'A',
    });
    componente.configuracaoForm.patchValue({ visibilidade: 'TODOS', duracaoMinutos: 30, dataEncerramento: '2099-01-10' });
    expect(componente.configuracaoForm.get('gabaritoAoFinal')!.value).toBeTrue();
    expect(componente.configuracaoForm.get('gabaritoAoFinal')!.disabled).toBeTrue();
    expect(componente.step3Valido).toBeFalse();

    await abrirBanco();
    botao('Adicionar').click();
    componente.removerQuestao(0);
    expect(componente.step3Valido).toBeTrue();
    componente.configuracaoForm.patchValue({ duracaoMinutos: null });
    expect(componente.step3Valido).toBeFalse();

    componente.configuracaoForm.patchValue({ visibilidade: 'AMIGOS' });
    expect(componente.configuracaoForm.get('gabaritoAoFinal')!.enabled).toBeTrue();
  });
});
