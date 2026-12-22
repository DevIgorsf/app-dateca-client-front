import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from 'src/environments/environment';
import { LigaDaTurma, LinhaDePontos, RankingDePontos } from 'src/app/interfaces/progresso';
import { RankingEntry } from 'src/app/shared/utils/ranking.util';

import { PontuacaoComponent } from './pontuacao.component';

const API = environment.ApiUrl;

function linha(posicao: number, nome: string, pontos: number, voce = false): LinhaDePontos {
  return { posicao, studentId: nome, nome, pontos, primeiras: 0, acertosDePrimeira: 0, revisoes: 0, dias: 1, voce };
}

describe('PontuacaoComponent', () => {
  let component: PontuacaoComponent;
  let fixture: ComponentFixture<PontuacaoComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PontuacaoComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(PontuacaoComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  function entradas(nome: 'geralEntries' | 'amigosEntries' | 'mesEntries' | 'ligaEntries'): RankingEntry[] {
    return (component as unknown as Record<string, () => RankingEntry[]>)[nome]();
  }

  function responderTudo(liga: LigaDaTurma, oculto = false) {
    http.expectOne(`${API}/progresso/ranking-semanal`).flush({ semanaInicio: '2026-12-21', semanaFim: '2026-12-27', linhas: [] });
    const mes: RankingDePontos = { inicio: '2026-12-01', fim: '2026-12-31',
      linhas: [linha(1, 'Bia', 90), linha(2, 'Ana', 40, true)], voce: linha(2, 'Ana', 40, true) };
    http.expectOne(`${API}/progresso/ranking-mensal`).flush(mes);
    http.expectOne(r => r.url === `${API}/progresso/liga`).flush(liga);
    http.expectOne(`${API}/aluno/ranking-geral`).flush([
      { index: 1, student: { name: 'Bia', points: 300, voce: false } },
      { index: 2, student: { name: 'Ana', points: 200, voce: true } },
    ]);
    http.expectOne(`${API}/aluno/perfil`).flush({ id: 1, registrationNumber: 1, name: 'Ana', phone: '', email: '', semester: 1,
      points: 200, rankingOculto: oculto });
    http.expectOne(r => r.url === `${API}/me/friends`).flush({ content: [
      { id: 'b', registrationNumber: 2, name: 'Bia', points: 300, friendSince: '', apareceNoRanking: true },
      { id: 'c', registrationNumber: 3, name: 'Caio', points: 500, friendSince: '', apareceNoRanking: false },
    ] });
    fixture.detectChanges();
  }

  it('mostra o mês, o geral pela marcação da API e os amigos sem quem saiu dos rankings', () => {
    responderTudo({ turmas: [], turma: null, ranking: null });

    expect(entradas('mesEntries').map(e => [e.position, e.name, e.points, e.isCurrentUser]))
      .toEqual([[1, 'Bia', 90, false], [2, 'Ana', 40, true]]);
    expect(entradas('geralEntries').find(e => e.isCurrentUser)?.position).toBe(2);
    expect(entradas('amigosEntries').map(e => e.name)).toEqual(['Bia', 'Ana']);
    expect(fixture.nativeElement.querySelector('.ranking__oculto')).toBeNull();
    http.verify();
  });

  it('troca a turma da liga e avisa quem saiu dos rankings', () => {
    const turmas = [{ id: 't1', nome: 'Turma A' }, { id: 't2', nome: 'Turma B' }];
    const ranking: RankingDePontos = { inicio: '2026-12-21', fim: '2026-12-27', linhas: [linha(1, 'Ana', 18, true)],
      voce: linha(1, 'Ana', 18, true) };
    responderTudo({ turmas, turma: turmas[0], ranking }, true);
    const meta = http.expectOne(r => r.url === `${API}/progresso/liga/meta`);
    expect(meta.request.params.get('turma')).toBe('t1');
    meta.flush({ questoes: 60, definida: true, feitas: 15, alunos: 2, semanaInicio: '2026-12-21', semanaFim: '2026-12-27' });
    expect(entradas('ligaEntries').map(e => e.name)).toEqual(['Ana']);
    expect(component['metaDaTurma']()?.feitas).toBe(15);
    expect(component['percentualDaMeta']()).toBe(25);
    expect(fixture.nativeElement.querySelector('.ranking__oculto')?.textContent).toContain('só você vê a sua posição');

    component['trocarTurma']('t2');
    const pedido = http.expectOne(r => r.url === `${API}/progresso/liga`);
    expect(pedido.request.params.get('turma')).toBe('t2');
    pedido.flush({ turmas, turma: turmas[1], ranking: { ...ranking, linhas: [linha(1, 'Davi', 30), linha(2, 'Ana', 18, true)] } });
    expect(entradas('ligaEntries').map(e => e.name)).toEqual(['Davi', 'Ana']);
    expect(component['metaDaTurma']()).toBeNull();
    http.expectOne(r => r.url === `${API}/progresso/liga/meta` && r.params.get('turma') === 't2')
      .flush('', { status: 500, statusText: 'Erro' });
    expect(component['metaDaTurma']()).toBeNull();
    component['trocarTurma']('t2');
    http.verify();
  });
});
