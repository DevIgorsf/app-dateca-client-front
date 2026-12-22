import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { PlacarDasFaculdades } from '../domain/faculdade';
import { PlacarDasFaculdadesComponent } from './placar-das-faculdades.component';

const API = environment.ApiUrl + '/progresso/faculdades';

function placar(periodo: 'SEMANA' | 'MES', sua: PlacarDasFaculdades['sua']): PlacarDasFaculdades {
  return {
    periodo, inicio: periodo === 'MES' ? '2026-12-01' : '2026-12-21', fim: periodo === 'MES' ? '2026-12-31' : '2026-12-27',
    minimo: 3, sua,
    linhas: [
      { posicao: 1, faculdade: 2, nome: 'Universidade Federal de Pernambuco', sigla: 'UFPE', uf: 'PE', alunos: 3,
        ativos: 2, pontos: 36, pontosPorAluno: 12, sua: false },
      { posicao: 2, faculdade: 1, nome: 'Faculdade de Medicina de Natal', sigla: null, uf: 'RN', alunos: 3, ativos: 1,
        pontos: 25, pontosPorAluno: 8.3, sua: true },
    ],
  };
}

async function estabilizar(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('PlacarDasFaculdadesComponent', () => {
  let fixture: ComponentFixture<PlacarDasFaculdadesComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PlacarDasFaculdadesComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(PlacarDasFaculdadesComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  function pedido(periodo: string) {
    return http.expectOne(r => r.url === API && r.params.get('periodo') === periodo);
  }

  it('mostra a semana com a posição da faculdade do aluno e troca para o mês', async () => {
    pedido('SEMANA').flush(placar('SEMANA', {
      faculdade: 1, nome: 'Faculdade de Medicina de Natal', aprovada: true, faltam: 0,
      linha: placar('SEMANA', null).linhas[1],
    }));
    await estabilizar(fixture);
    expect(tela.querySelector('.sua')?.textContent).toContain('está em 2º lugar, com 8,3 pontos por aluno');
    expect(tela.textContent).toContain('de 21/12 a 27/12');
    expect(tela.textContent).toContain('Zera toda segunda-feira.');
    const linhas = [...tela.querySelectorAll('.linhas li')];
    expect(linhas.length).toBe(2);
    expect(linhas[0].textContent).toContain('UFPE · PE · 2 de 3 alunos pontuaram');
    expect(linhas[0].textContent).toContain('12,0');
    expect(linhas[1].classList).toContain('sua');

    (tela.querySelectorAll('.periodos button')[1] as HTMLButtonElement).click();
    pedido('MES').flush(placar('MES', null));
    await estabilizar(fixture);
    expect(tela.textContent).toContain('Recomeça todo dia 1.');
    expect(tela.querySelector('.sua')?.textContent).toContain('Informe sua faculdade em');
    expect(tela.querySelector('.periodos button.ativo')?.textContent).toContain('Mês');
  });

  it('explica a sugestão em análise e quantos colegas faltam', async () => {
    pedido('SEMANA').flush(placar('SEMANA', { faculdade: 5, nome: 'Nova', aprovada: false, faltam: 0, linha: null }));
    await estabilizar(fixture);
    expect(tela.querySelector('.sua')?.textContent).toContain('Sua sugestão Nova está em análise');

    (tela.querySelectorAll('.periodos button')[1] as HTMLButtonElement).click();
    pedido('MES').flush({ ...placar('MES', { faculdade: 6, nome: 'Pequena', aprovada: true, faltam: 1, linha: null }), linhas: [] });
    await estabilizar(fixture);
    expect(tela.querySelector('.sua')?.textContent).toContain('Falta 1 colega');
    expect(tela.textContent).toContain('Nenhuma faculdade tem 3 alunos ainda.');
  });

  it('avisa quando o placar não carrega', async () => {
    pedido('SEMANA').flush(null, { status: 500, statusText: 'Erro' });
    await estabilizar(fixture);
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('Não foi possível carregar');
  });
});
