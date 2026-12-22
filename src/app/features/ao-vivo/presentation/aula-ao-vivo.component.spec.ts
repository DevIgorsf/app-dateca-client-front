import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { AulaDoAluno } from '../domain/aula-ao-vivo';
import { AulaAoVivoComponent } from './aula-ao-vivo.component';
import { AvisoAoVivoComponent } from './aviso-ao-vivo.component';

const API = environment.ApiUrl + '/ao-vivo';

const pergunta: AulaDoAluno = {
  id: 'a1', titulo: 'Revisão de cardiologia', turma: 'Turma A', numero: 1, total: 2, fase: 'PERGUNTA',
  questao: { id: 'q1', numero: 1, enunciado: 'Qual a conduta?', imagens: [], alternativas: [
    { letra: 'A', texto: 'Observar', imagens: [] }, { letra: 'B', texto: 'Operar', imagens: [] },
  ] },
  minhaResposta: null, gabarito: null, acertou: null, meusPontos: 0, minhaPosicao: null, placar: [],
};

describe('AulaAoVivoComponent', () => {
  let fixture: ComponentFixture<AulaAoVivoComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  const alternativa = (letra: string) =>
    [...tela.querySelectorAll('.alternativas button')].find(b => b.textContent?.trim().startsWith(letra)) as HTMLButtonElement;

  beforeEach(() => {
    jasmine.clock().install();
    TestBed.configureTestingModule({
      imports: [AulaAoVivoComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(AulaAoVivoComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
  });

  afterEach(() => {
    fixture.destroy();
    jasmine.clock().uninstall();
    http.verify();
  });

  it('responde uma vez e acompanha o resultado do professor', () => {
    http.expectOne(API).flush(pergunta);
    fixture.detectChanges();
    expect(tela.textContent).toContain('questão 1 de 2');
    alternativa('B').click();
    const pedido = http.expectOne({ method: 'POST', url: API + '/a1/responder' });
    expect(pedido.request.body).toEqual({ questao: 'q1', alternativa: 'B' });
    pedido.flush({ ...pergunta, minhaResposta: 'B' });
    fixture.detectChanges();
    expect(tela.querySelector('[role=status]')?.textContent).toContain('Resposta enviada.');
    expect(alternativa('A').disabled).toBeTrue();

    jasmine.clock().tick(2000);
    http.expectOne(API).flush({ ...pergunta, fase: 'RESULTADO', minhaResposta: 'B', gabarito: 'A', acertou: false,
      minhaPosicao: 2, placar: [
        { posicao: 1, nome: 'Ana', pontos: 950, acertos: 1, voce: false },
        { posicao: 2, nome: 'Bia', pontos: 0, acertos: 0, voce: true },
      ] });
    fixture.detectChanges();
    expect(tela.querySelector('[role=status]')?.textContent).toContain('A certa é A.');
    expect(alternativa('A').classList).toContain('certa');
    expect(tela.textContent).toContain('Você está em 2º lugar');
    expect(tela.querySelector('.placar li.voce')?.textContent).toContain('Você');
  });

  it('avisa quando a questão já fechou e mostra o placar final', () => {
    http.expectOne(API).flush(pergunta);
    fixture.detectChanges();
    alternativa('A').click();
    http.expectOne(API + '/a1/responder').flush({ message: 'Esta questão já foi encerrada.' }, { status: 409, statusText: 'Conflict' });
    http.expectOne(API).flush({ ...pergunta, fase: 'RESULTADO', gabarito: 'A', acertou: null });
    fixture.detectChanges();
    expect(tela.textContent).toContain('Você não respondeu. A certa é A.');

    jasmine.clock().tick(2000);
    http.expectOne(API).flush({ ...pergunta, fase: 'ENCERRADA', questao: null, meusPontos: 0, placar: [] });
    fixture.detectChanges();
    expect(tela.textContent).toContain('Placar final');
  });

  it('sem aula, explica onde ela aparece', () => {
    http.expectOne(API).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(tela.textContent).toContain('Nenhuma aula ao vivo nas suas turmas agora.');
  });
});

describe('AvisoAoVivoComponent', () => {
  it('aparece no início só com aula aberta, sem ficar consultando', () => {
    jasmine.clock().install();
    TestBed.configureTestingModule({
      imports: [AvisoAoVivoComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(AvisoAoVivoComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(API).flush(pergunta);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(link?.textContent).toContain('Aula ao vivo agora');
    expect(link?.getAttribute('href')).toBe('/client/ao-vivo');
    jasmine.clock().tick(10000);
    http.verify();
    fixture.destroy();
    jasmine.clock().uninstall();
  });
});
