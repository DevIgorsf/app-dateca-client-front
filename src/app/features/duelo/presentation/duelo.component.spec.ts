import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { Duelo } from '../domain/duelo';
import { DueloComponent } from './duelo.component';

const API = environment.ApiUrl + '/duelos';

const questao = {
  id: 'q1', statement: 'Qual a conduta?', alternativeA: 'Observar', alternativeB: 'Operar', alternativeC: 'Medicar',
  alternativeD: null, alternativeE: null, images: [], provaTitulo: 'ENARE 2025', numeroQuestao: 12,
};

function duelo(parcial: Partial<Duelo>): Duelo {
  return {
    id: 'd1', fase: 'CONVITE', souDesafiante: true,
    voce: { id: 'ana', nome: 'Ana Lima', pontos: 0, acertos: 0 },
    oponente: { id: 'bia', nome: 'Bia Souza', pontos: 0, acertos: 0 },
    total: 5, numero: 0, restanteMs: 290_000, questao: null, minhaResposta: null, oponenteRespondeu: false,
    gabarito: null, acertei: null, oponenteAcertou: null, resultado: null,
    confronto: { vitorias: 0, derrotas: 0, empates: 0 }, ...parcial,
  };
}

describe('DueloComponent', () => {
  let fixture: ComponentFixture<DueloComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    // O relógio falso segura a consulta periódica: cada teste responde só o que pede.
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-12-22T10:00:00Z'));
    TestBed.configureTestingModule({
      imports: [DueloComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(DueloComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    http.verify();
  });

  function abrir(atual: Duelo | null) {
    http.expectOne(`${API}/atual`).flush(atual, atual ? {} : { status: 204, statusText: 'No Content' });
    http.expectOne(r => r.url.endsWith('me/friends')).flush({ content: [{ id: 'bia', name: 'Bia Souza', registrationNumber: 2,
      points: 0, friendSince: '2026-12-01T10:00:00' }] });
    fixture.detectChanges();
  }

  function botao(texto: string) {
    return [...tela.querySelectorAll('button')].find(b => b.textContent?.includes(texto)) as HTMLButtonElement;
  }

  it('chama um amigo e espera ele aceitar', () => {
    abrir(null);
    botao('10 questões').click();
    fixture.detectChanges();
    botao('Duelar').click();
    const pedido = http.expectOne({ method: 'POST', url: API });
    expect(pedido.request.body).toEqual({ amigo: 'bia', questoes: 10 });
    pedido.flush(duelo({ total: 10 }));
    fixture.detectChanges();
    expect(tela.textContent).toContain('Esperando Bia Souza aceitar');
    expect(tela.textContent).toContain('vale por mais 4:50');
    jasmine.clock().tick(60_000);
    // A consulta de cada segundo foi para a API; responde só a última.
    http.match(`${API}/atual`).forEach(r => r.flush(duelo({ total: 10, restanteMs: 230_000 })));
    fixture.detectChanges();
    expect(tela.textContent).toContain('vale por mais 3:50');
    botao('Cancelar convite').click();
    http.expectOne({ method: 'POST', url: `${API}/d1/cancelar` }).flush(duelo({ fase: 'CANCELADO', restanteMs: null }));
    fixture.detectChanges();
    expect(tela.textContent).toContain('Você cancelou o convite.');
    expect(botao('Duelar')).toBeTruthy();
  });

  it('aceita o convite recebido e vê a contagem', () => {
    abrir(duelo({ souDesafiante: false }));
    expect(tela.textContent).toContain('Bia Souza chamou você para um duelo');
    botao('Aceitar e começar').click();
    http.expectOne({ method: 'POST', url: `${API}/d1/aceitar` })
      .flush(duelo({ souDesafiante: false, fase: 'CONTAGEM', restanteMs: 4_200 }));
    fixture.detectChanges();
    expect(tela.querySelector('.contagem')?.textContent).toContain('5');
    expect(botao('Duelar')).toBeUndefined();
  });

  it('responde a pergunta e vê o gabarito no resultado', () => {
    abrir(duelo({ fase: 'PERGUNTA', numero: 1, restanteMs: 15_000, questao, oponenteRespondeu: true }));
    expect(tela.textContent).toContain('Questão 1 de 5');
    expect(tela.textContent).toContain('Bia Souza já respondeu.');
    expect(tela.querySelector('.tempo')?.textContent).toContain('15 s');
    botao('Operar').click();
    const pedido = http.expectOne({ method: 'POST', url: `${API}/d1/responder` });
    expect(pedido.request.body).toEqual({ numero: 1, alternativa: 'B' });
    pedido.flush(duelo({ fase: 'RESULTADO', numero: 1, restanteMs: 5_000, questao, minhaResposta: 'B', gabarito: 'C',
      acertei: false, oponenteAcertou: true, oponenteRespondeu: true,
      oponente: { id: 'bia', nome: 'Bia Souza', pontos: 925, acertos: 1 } }));
    fixture.detectChanges();
    expect(botao('Operar').classList).toContain('errada');
    expect(botao('Medicar').classList).toContain('certa');
    expect(tela.querySelector('.situacao')?.textContent).toContain('Você errou.');
    expect(tela.querySelector('.placar')?.textContent).toContain('925');
  });

  it('mostra quem venceu e pede revanche', () => {
    abrir(duelo({ fase: 'ENCERRADO', restanteMs: null, resultado: 'VITORIA', total: 5,
      voce: { id: 'ana', nome: 'Ana Lima', pontos: 2900, acertos: 3 },
      confronto: { vitorias: 2, derrotas: 1, empates: 0 } }));
    expect(tela.textContent).toContain('Você venceu!');
    expect(tela.textContent).toContain('2 vitórias, 1 derrota e 0 empates');
    botao('Revanche').click();
    const pedido = http.expectOne({ method: 'POST', url: API });
    expect(pedido.request.body).toEqual({ amigo: 'bia', questoes: 5 });
    pedido.flush({ message: 'Bia está em outro duelo agora. Tente daqui a pouco.' }, { status: 409, statusText: 'Conflict' });
    http.expectOne(`${API}/atual`).flush(duelo({ fase: 'ENCERRADO', restanteMs: null, resultado: 'VITORIA' }));
    fixture.detectChanges();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('Bia está em outro duelo agora.');
  });
});
