import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { Type } from '@angular/core';
import { environment } from 'src/environments/environment';
import { Chamado } from '../domain/chamados';
import { AjudaComponent } from './ajuda.component';
import { ChamadoComponent } from './chamado.component';
import { ReportarErroComponent } from './reportar-erro.component';

const API = environment.ApiUrl + '/chamados';
const espera = () => new Promise(resolve => setTimeout(resolve));
const chamado: Chamado = {
  id: 7, tipo: 'DUVIDA_PLATAFORMA', status: 'EM_ANALISE', motivo: null, questao: null, criadoEm: '2026-12-28T12:00:00Z',
  podeResponder: true, podeReabrir: false,
  mensagens: [
    { id: 1, daAdministracao: false, texto: '<img src=x onerror=alert(1)>', retida: false, criadaEm: '2026-12-28T12:00:00Z', anexos: [] },
    { id: 2, daAdministracao: true, texto: null, retida: true, criadaEm: '2026-12-28T13:00:00Z', anexos: [] },
  ],
};

describe('Chamados do aluno', () => {
  let http: HttpTestingController;
  let tela: HTMLElement;
  let atualizar: () => Promise<void>;

  function preparar(tipo: string | null = null) {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: ActivatedRoute, useValue: {
        snapshot: { queryParamMap: convertToParamMap(tipo ? { tipo } : {}) },
        paramMap: new BehaviorSubject(convertToParamMap({ id: '7' })), queryParamMap: of(convertToParamMap({})),
      } }] });
    http = TestBed.inject(HttpTestingController);
  }

  function criar<T>(componente: Type<T>, entradas: Record<string, unknown> = {}): ComponentFixture<T> {
    const fixture = TestBed.createComponent(componente);
    Object.entries(entradas).forEach(([nome, valor]) => fixture.componentRef.setInput(nome, valor));
    tela = fixture.nativeElement;
    fixture.detectChanges();
    atualizar = async () => { await espera(); fixture.detectChanges(); await espera(); fixture.detectChanges(); };
    return fixture;
  }

  const botao = (texto: string) => [...tela.querySelectorAll('button')].find(b => b.textContent!.includes(texto))!;
  function escrever(texto: string) {
    const campo = tela.querySelector('textarea')!;
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
  }
  async function dados(corpo: FormData) {
    return JSON.parse(await (corpo.get('dados') as Blob).text());
  }

  afterEach(() => {
    tela.querySelectorAll('dialog').forEach(d => d.close());
    http.verify();
  });

  it('com o gabarito na tela, o motivo vem marcado, a falha preserva o texto e o envio leva ao chamado', async () => {
    preparar();
    criar(ReportarErroComponent, { questao: 'q1', comGabarito: true });
    botao('Reportar erro no gabarito').click();
    await atualizar();
    expect(tela.querySelector('dialog')!.open).toBeTrue();
    expect(tela.textContent).toContain('Dúvidas sobre a matéria não são respondidas');
    escrever('É a letra C');
    await atualizar();
    botao('Enviar').click();
    http.expectOne(API).flush(null, { status: 500, statusText: 'Erro' });
    await atualizar();
    expect(tela.querySelector('[role=alert]')!.textContent).toContain('continua aqui');
    expect(tela.querySelector('textarea')!.value).toBe('É a letra C');

    botao('Enviar').click();
    const pedido = http.expectOne(API);
    expect(await dados(pedido.request.body)).toEqual({ tipo: 'ERRO_QUESTAO', questao: 'q1', motivo: 'GABARITO', texto: 'É a letra C' });
    pedido.flush({ id: 7 });
    await atualizar();
    expect(tela.querySelector('dialog')!.open).toBeFalse();
    expect(tela.querySelector('a')!.getAttribute('href')).toBe('/client/ajuda/chamados/7');
  });

  it('antes da resposta, o motivo não vem marcado e o envio não oferece sair da prova', async () => {
    preparar();
    const navegar = spyOn(TestBed.inject(Router), 'navigateByUrl');
    const fixture = criar(ReportarErroComponent, { questao: 'q1' });
    botao('Reportar erro').click();
    await atualizar();
    escrever('Imagem ilegível');
    await atualizar();
    expect(botao('Enviar').disabled).toBeTrue();
    fixture.componentInstance.motivo.set('IMAGEM');
    await atualizar();
    // O tempo acaba com a janela aberta: o texto e o motivo continuam.
    fixture.componentRef.setInput('comGabarito', true);
    await atualizar();
    expect(tela.querySelector('dialog')!.open).toBeTrue();
    expect(tela.querySelector('textarea')!.value).toBe('Imagem ilegível');
    fixture.componentRef.setInput('comGabarito', false);
    botao('Enviar').click();
    http.expectOne(API).flush({ id: 8 });
    await atualizar();
    expect(tela.textContent).toContain('Erro reportado');
    expect(tela.querySelector('a')).toBeNull();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('o problema na plataforma informa e envia os dados técnicos', async () => {
    preparar('PROBLEMA_PLATAFORMA');
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    criar(AjudaComponent);
    http.expectOne(r => r.url === API).flush({ content: [], totalElements: 0 });
    await atualizar();
    expect(tela.textContent).toContain('Você ainda não abriu chamados');
    expect(tela.textContent).toContain('o navegador, o tamanho da tela');
    escrever('Travou');
    await atualizar();
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    const pedido = http.expectOne(API);
    const corpo = await dados(pedido.request.body);
    expect(Object.keys(corpo.tecnicos).sort()).toEqual(['navegador', 'rota', 'tela', 'versaoApp']);
    pedido.flush({ id: 9 });
    await atualizar();
    expect(navegar.calls.mostRecent().args[0]).toEqual(['/client/ajuda/chamados', 9]);
  });

  it('o erro em questão escolhe entre as recentes, e a lista mostra a resposta nova', async () => {
    preparar();
    criar(AjudaComponent);
    http.expectOne(r => r.url === API).flush({ totalElements: 1, content: [{ id: 3, tipo: 'ERRO_QUESTAO', status: 'AGUARDANDO_ALUNO',
      trecho: 'Letra C', criadoEm: chamado.criadoEm, atualizadoEm: chamado.criadoEm, naoLido: true, questao: null }] });
    await atualizar();
    expect(tela.querySelector('.lista')!.textContent).toContain('Nova resposta');
    expect(tela.querySelector('.lista')!.textContent).toContain('Aguardando você');
    botao('Erro em uma questão').click();
    http.expectOne(API + '/questoes-recentes').flush([{ id: 'q1', prova: 'p', titulo: 'ENARE', numero: 4, trecho: 'Paciente' }]);
    await atualizar();
    expect(tela.querySelector('select')!.textContent).toContain('ENARE · questão 4');
  });

  it('a conversa é texto puro, avisa da resposta retida e preserva o texto quando o envio falha', async () => {
    preparar();
    criar(ChamadoComponent);
    http.expectOne(API + '/7').flush(chamado);
    await atualizar();
    expect(tela.querySelector('.conversa img')).toBeNull();
    expect(tela.querySelector('.texto')!.textContent).toBe('<img src=x onerror=alert(1)>');
    expect(tela.textContent).toContain('Para não revelar o gabarito');
    escrever('Obrigado');
    await atualizar();
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectOne(API + '/7/mensagens').flush({ message: 'Você enviou muitas mensagens.' }, { status: 429, statusText: 'x' });
    await atualizar();
    expect(tela.querySelector('[role=alert]')!.textContent).toContain('muitas mensagens');
    expect(tela.querySelector('textarea')!.value).toBe('Obrigado');
  });

  it('o resolvido oferece reabrir', async () => {
    preparar();
    criar(ChamadoComponent);
    http.expectOne(API + '/7').flush({ ...chamado, status: 'RESOLVIDO', podeResponder: false, podeReabrir: true });
    await atualizar();
    escrever('Voltou');
    await atualizar();
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectOne(API + '/7/reabrir').flush({ ...chamado, status: 'ABERTO' });
    await atualizar();
    expect(tela.querySelector('.estado')!.textContent).toContain('Aberto');
    expect(tela.querySelector('textarea')!.value).toBe('');
  });
});
