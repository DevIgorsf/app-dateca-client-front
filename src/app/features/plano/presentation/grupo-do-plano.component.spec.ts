import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { MeuGrupo, linkDoGrupo, normalizarCodigo } from '../domain/grupo';
import { GrupoDoPlanoComponent } from './grupo-do-plano.component';

const BASE = environment.ApiUrl + '/acessos/me/grupo';

const titular: MeuGrupo = {
  posicao: 'TITULAR', titular: 'Ana Souza', planos: ['Turma 5'], vigente: true, fim: '2027-02-01T03:00:00Z',
  codigo: 'ABCDEFGH', pessoas: 2, maximo: 5,
  integrantes: [
    { conta: 1, nome: 'Ana Souza', titular: true, entrouEm: null },
    { conta: 2, nome: 'Bia Lima', titular: false, entrouEm: '2026-12-22T12:00:00Z' },
  ],
};

const espera = () => new Promise(resolve => setTimeout(resolve));

describe('GrupoDoPlanoComponent', () => {
  let fixture: ComponentFixture<GrupoDoPlanoComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  function criar(convite: string | null = null) {
    fixture = TestBed.createComponent(GrupoDoPlanoComponent);
    fixture.componentRef.setInput('convite', convite);
    tela = fixture.nativeElement;
    fixture.detectChanges();
  }

  async function atualizar() {
    await espera();
    fixture.detectChanges();
  }

  function botao(texto: string) {
    return [...tela.querySelectorAll('button')].find(b => b.textContent?.trim() === texto) as HTMLButtonElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GrupoDoPlanoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('normaliza o código e monta o link do convite', () => {
    expect(normalizarCodigo(' abcd-efgh ')).toBe('ABCDEFGH');
    expect(normalizarCodigo('ABCD-EFG0')).toBeNull();
    expect(linkDoGrupo('https://app.dateca', 'ABCDEFGH')).toBe('https://app.dateca/client/plano?grupo=ABCDEFGH');
  });

  it('mostra ao titular o código, os colegas e remove com confirmação', async () => {
    criar();
    http.expectOne(BASE).flush(titular);
    await atualizar();
    expect(tela.textContent).toContain('ABCD-EFGH');
    expect(tela.textContent).toContain('2 de 5 pessoas');
    expect(tela.textContent).toContain('até 31/01/2027');
    expect(tela.querySelector('.selo')?.textContent).toBe('titular');

    (tela.querySelector('[aria-label="Remover Bia Lima do grupo"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(tela.textContent).toContain('Remover Bia Lima?');
    (tela.querySelector('.confirmar button') as HTMLButtonElement).click();
    http.expectOne(r => r.method === 'DELETE' && r.url === BASE + '/membros/2')
      .flush({ ...titular, pessoas: 1, integrantes: [titular.integrantes[0]] });
    await atualizar();
    expect(tela.textContent).toContain('1 de 5 pessoas');
    expect(tela.textContent).toContain('Bia Lima saiu do grupo');
    expect(tela.querySelector('.confirmar')).toBeNull();
  });

  it('gera um código novo', async () => {
    criar();
    http.expectOne(BASE).flush(titular);
    await atualizar();
    botao('Gerar novo código').click();
    http.expectOne(r => r.method === 'POST' && r.url === BASE + '/codigo').flush({ ...titular, codigo: 'JKMNPQRS' });
    await atualizar();
    expect(tela.textContent).toContain('JKMN-PQRS');
  });

  it('pelo link, mostra o convite, entra e avisa que o plano mudou', async () => {
    criar('abcd-efgh');
    let mudou = 0;
    fixture.componentInstance.mudou.subscribe(() => mudou++);
    http.expectOne(BASE).flush(null, { status: 204, statusText: 'Sem grupo' });
    await espera();
    http.expectOne(BASE + '/convites/ABCDEFGH').flush({ titular: 'Ana', planos: ['Turma 5'], vigente: true, pessoas: 2, maximo: 5 });
    await atualizar();
    expect(tela.textContent).toContain('Ana convidou você para o grupo do plano Turma 5');

    botao('Entrar no grupo').click();
    const pedido = http.expectOne(r => r.method === 'POST' && r.url === BASE + '/entrar');
    expect(pedido.request.body).toEqual({ codigo: 'ABCDEFGH' });
    pedido.flush({ ...titular, posicao: 'MEMBRO', codigo: null, pessoas: 3 });
    await atualizar();
    expect(mudou).toBe(1);
    expect(tela.textContent).toContain('Você está no grupo de Ana Souza');
    expect(tela.textContent).not.toContain('Remover');
  });

  it('mostra a recusa da API ao entrar pelo código digitado', async () => {
    criar();
    http.expectOne(BASE).flush(null, { status: 204, statusText: 'Sem grupo' });
    await atualizar();
    const campo = tela.querySelector('input') as HTMLInputElement;
    campo.value = '123';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    botao('Entrar').click();
    await atualizar();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('8 letras');

    campo.value = 'JKMN-PQRS';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    botao('Entrar').click();
    http.expectOne(BASE + '/entrar').flush({ message: 'O grupo já tem 5 pessoas.' }, { status: 409, statusText: 'Conflito' });
    await atualizar();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('5 pessoas');
  });

  it('membro sai do grupo com confirmação', async () => {
    criar();
    let mudou = 0;
    fixture.componentInstance.mudou.subscribe(() => mudou++);
    http.expectOne(BASE).flush({ ...titular, posicao: 'MEMBRO', codigo: null });
    await atualizar();
    botao('Sair do grupo').click();
    fixture.detectChanges();
    expect(tela.textContent).toContain('o plano do grupo deixa de valer para você');
    (tela.querySelector('.confirmar button') as HTMLButtonElement).click();
    http.expectOne(BASE + '/sair').flush(null, { status: 204, statusText: 'Sem conteúdo' });
    await atualizar();
    expect(mudou).toBe(1);
    expect(tela.textContent).toContain('Você saiu do grupo.');
    expect(tela.textContent).toContain('Tem o código de um grupo?');
  });
});
