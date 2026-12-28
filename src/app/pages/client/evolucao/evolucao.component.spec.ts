import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Evolucao } from 'src/app/interfaces/desempenho';
import { environment } from 'src/environments/environment';
import { EvolucaoComponent } from './evolucao.component';
import { graficoDoTopico } from './evolucao-grafico';

const evolucao: Evolucao = {
  semanaInicial: '2026-11-30',
  semanaFinal: '2026-12-14',
  totais: { respondidas: 10, acertos: 4, taxa: 0.4 },
  topicos: [{
    topico: 'Álgebra', total: 10, acertos: 4, taxa: 0.4, alunos: 1, tendencia: 'CAINDO', variacao: -0.25,
    semanas: [
      { inicio: '2026-11-30', total: 5, acertos: 3, taxa: 0.6 },
      { inicio: '2026-12-07', total: 0, acertos: 0, taxa: null },
      { inicio: '2026-12-14', total: 5, acertos: 1, taxa: 0.2 },
    ],
  }],
  pontosFracos: [{ topico: 'Álgebra', total: 10, taxa: 0.4, tendencia: 'CAINDO' }],
};

describe('EvolucaoComponent', () => {
  const api = environment.ApiUrl + '/desempenho/evolucao';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EvolucaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  it('mostra totais e pontos fracos e recarrega ao trocar o período', () => {
    const fixture = TestBed.createComponent(EvolucaoComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api + '?semanas=12').flush(evolucao);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('40%');
    expect(texto).toContain('Pontos fracos');
    expect(texto).toContain('-25 p.p.');

    fixture.componentInstance.mudarPeriodo('4');
    http.expectOne(api + '?semanas=4').flush({ ...evolucao, topicos: [], pontosFracos: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ainda não há respostas neste período.');
    http.verify();
  });

  it('separa os brancos e não elogia quem ainda respondeu pouco', () => {
    const fixture = TestBed.createComponent(EvolucaoComponent);
    TestBed.inject(HttpTestingController).expectOne(api + '?semanas=12').flush({
      ...evolucao, totais: { respondidas: 1, acertos: 0, taxa: 0, emBranco: 75 },
      topicos: [{ ...evolucao.topicos[0], total: 1, acertos: 0, taxa: 0 }], pontosFracos: [],
    });
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('75 em branco, fora da taxa');
    expect(texto).toContain('Ainda faltam respostas para avaliar seus tópicos.');
    expect(texto).not.toContain('Continue assim');
  });

  it('não desenha ponto em semana sem respostas e traceja o trecho que a atravessa', () => {
    const grafico = graficoDoTopico(evolucao.topicos[0]);
    const serie = grafico.data.datasets[0];

    expect(serie.data).toEqual([60, null, 20]);
    expect(grafico.data.labels).toEqual(['30/11', '07/12', '14/12']);
    const segmento = serie.segment as { borderDash: (ctx: unknown) => number[] };
    const tracejado = segmento.borderDash;
    expect(tracejado({ p0: { skip: false }, p1: { skip: true } })).toEqual([6, 4]);
    expect(tracejado({ p0: { skip: false }, p1: { skip: false } })).toEqual([]);
  });
});
