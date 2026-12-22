import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ProvaResumoDTO } from 'src/app/interfaces/prova';
import { PointsEnum } from 'src/app/interfaces/pointsEnum';
import { MinhasProvasComponent } from './minhas-provas.component';

const API = environment.ApiUrl;

const sorteada: ProvaResumoDTO = {
  id: 'd1', titulo: 'Desafio rápido · 5 questões', disciplina: 'Banco geral', dificuldade: PointsEnum.Regular, capaUrl: null,
  status: 'Ativo', participantes: 1, rankingDisponivel: true, dataAbertura: null, horaAbertura: null,
  dataEncerramento: '2026-12-29', maxParticipantes: null, visibilidade: 'AMIGOS', criadaEm: '2026-12-22T10:00:00',
  duracaoMinutos: 10, gabaritoAoFinal: false, sorteada: true,
};

describe('MinhasProvasComponent', () => {
  let fixture: ComponentFixture<MinhasProvasComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MinhasProvasComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(MinhasProvasComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(`${API}/prova/minhas`).flush([sorteada]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('o desafio rápido aparece para o autor responder, sem editar', () => {
    expect(tela.textContent).toContain('Desafio rápido: você também responde');
    const responder = [...tela.querySelectorAll('a')].find(a => a.textContent?.includes('Responder ou ver ranking'));
    expect(responder?.getAttribute('href')).toBe('/client/provas/responder/d1');
    expect(tela.querySelector('a[aria-label=Editar]')).toBeNull();
  });

  it('cria o desafio rápido e leva direto para responder', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    [...tela.querySelectorAll('button')].find(b => b.textContent?.includes('10 questões'))!.click();

    const pedido = http.expectOne({ method: 'POST', url: `${API}/prova/desafio-rapido` });
    expect(pedido.request.body).toEqual({ questoes: 10 });
    pedido.flush({ id: 'd2', questoes: 10, minutos: 20, encerramento: '2026-12-29' });
    expect(navegar).toHaveBeenCalledWith(['/client/provas/responder', 'd2']);
  });

  it('mostra o motivo quando o banco não tem questões suficientes', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    [...tela.querySelectorAll('button')].find(b => b.textContent?.includes('5 questões'))!.click();
    http.expectOne(`${API}/prova/desafio-rapido`).flush(
      { message: 'O banco ainda não tem questões suficientes para o desafio.' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(tela.querySelector('.toast')?.textContent).toContain('não tem questões suficientes');
  });
});
