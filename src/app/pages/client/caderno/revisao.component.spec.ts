import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { RevisaoComponent } from './revisao.component';
import { quandoRevisar, hojeEmBrasilia } from './caderno-datas';

describe('RevisaoComponent', () => {
  const api = environment.ApiUrl + '/caderno';
  const questao = { id: 'q1', statement: '2 + 2', alternativeA: '3', alternativeB: '4', imagens: [] };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RevisaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  it('responde uma questão por vez e mostra quando ela volta', () => {
    const component = TestBed.createComponent(RevisaoComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api + '/revisoes').flush({
      total: 1, itens: [{ itemId: 'i1', questao, topico: 'Aritmética', origem: 'Prova', caixa: 1, erros: 1 }],
    });

    component.responder();
    http.expectNone(api + '/i1/revisao');
    component.escolha.set('B');
    component.responder();
    const envio = http.expectOne(api + '/i1/revisao');
    expect(envio.request.body).toEqual({ respostaEscolhida: 'B' });
    envio.flush({
      correta: true, correctAnswer: 'B', comment: null, caixa: 2, acertosSeguidos: 1,
      proximaRevisao: '2026-12-19', concluida: false, restantesHoje: 0,
    });
    expect(component.acertos()).toBe(1);

    component.proxima();
    expect(component.terminou()).toBeTrue();
    http.verify();
  });

  it('descreve a próxima revisão em dias de Brasília', () => {
    expect(quandoRevisar('2026-12-16', '2026-12-16')).toBe('hoje');
    expect(quandoRevisar('2026-12-17', '2026-12-16')).toBe('amanhã');
    expect(quandoRevisar('2026-12-19', '2026-12-16')).toBe('em 3 dias (19/12)');
    // 01:00 UTC do dia 16 ainda é dia 15 em Brasília.
    expect(hojeEmBrasilia(new Date('2026-12-16T01:00:00Z'))).toBe('2026-12-15');
  });
});
