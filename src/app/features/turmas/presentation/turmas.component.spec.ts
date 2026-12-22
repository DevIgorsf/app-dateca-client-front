import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { TurmasComponent } from './turmas.component';

const api = environment.ApiUrl + '/turmas';
const convite = '12345678-abcd-abcd-abcd-123456789abc';
const turma = { id: 't1', nome: 'Redes A', periodo: '2026/2', disciplina: 'Redes', ativa: true };
const prova = (provaId: string, situacao: string, status = 'Ativo') => ({
  provaId, turma: 'Redes A', titulo: 'Prova ' + provaId, situacao, status,
  abertura: null, encerramento: null, minutos: 30, gabaritoAoFinal: false,
});

describe('TurmasComponent', () => {
  let fixture: ComponentFixture<TurmasComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TurmasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TurmasComponent);
    tela = fixture.nativeElement;
  });
  afterEach(() => http.verify());

  /** Deixa correr as promessas entre uma resposta e a próxima requisição. */
  const mostrar = async () => { await new Promise(r => setTimeout(r)); fixture.detectChanges(); };
  const painel = () => http.expectOne({ method: 'GET', url: api + '/minhas' });
  const botao = (texto: string) => [...tela.querySelectorAll('button')]
    .find(b => b.textContent?.trim() === texto && !b.closest('dialog:not([open])')) as HTMLButtonElement;
  async function abrir(provas: object[] = []) {
    painel().flush({ turmas: [turma], provas });
    await mostrar();
  }
  async function entrar(codigo: string) {
    const campo = tela.querySelector('input')!;
    campo.value = codigo;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('leva à prova conforme a situação do aluno', async () => {
    await abrir([prova('p1', 'CONVOCADO'), prova('p2', 'INICIADO'), prova('p3', 'ENTREGUE', 'Encerrado'),
      prova('p4', 'AUTOMATICO', 'Encerrado'), prova('p5', 'DISPENSADO'), prova('p6', 'AUSENTE', 'Encerrado'),
      prova('p7', 'CONVOCADO', 'Agendado')]);
    expect([...tela.querySelectorAll('article a')].map(a => [a.getAttribute('href'), a.textContent?.trim()])).toEqual([
      ['/client/provas/responder/p1', 'Responder'], ['/client/provas/responder/p2', 'Continuar'],
      ['/client/provas/responder/p3', 'Ver resultado'], ['/client/provas/responder/p4', 'Ver resultado'],
    ]);
  });

  it('recusa código incompleto sem chamar a API', async () => {
    await abrir();
    await entrar('123');
    http.expectNone(api + '/entrar');
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('código completo do convite');
  });

  it('entra uma única vez com o código e recarrega o painel', async () => {
    await abrir();
    await entrar(' ' + convite + ' ');
    await entrar(convite);
    const pedido = http.expectOne({ method: 'POST', url: api + '/entrar' });
    expect(pedido.request.body).toEqual({ codigo: convite });
    pedido.flush(null);
    await mostrar();
    painel().flush({ turmas: [turma, { ...turma, id: 't2', nome: 'Redes B' }], provas: [] });
    await mostrar();
    expect(tela.querySelectorAll('article').length).toBe(2);
    expect(tela.querySelector('[role=status]')?.textContent).toContain('Matrícula confirmada.');
    expect(tela.querySelector('input')!.value).toBe('');
  });

  it('mostra o motivo da recusa e mantém o código e as turmas', async () => {
    await abrir();
    await entrar(convite);
    http.expectOne(api + '/entrar').flush({ mensagem: 'Convite vencido.' }, { status: 409, statusText: 'Conflict' });
    await mostrar();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('Convite vencido.');
    expect(tela.querySelector('input')!.value).toBe(convite);
    expect(tela.querySelectorAll('article').length).toBe(1);
  });

  it('mostra a instituição da turma e a recusa de quem não tem vaga nela', async () => {
    painel().flush({ turmas: [{ ...turma, nomeDaInstituicao: 'Hospital Escola' }], provas: [] });
    await mostrar();
    expect(tela.querySelector('article')?.textContent).toContain('Redes · 2026/2 · Hospital Escola');
    await entrar(convite);
    http.expectOne(api + '/entrar').flush({ message: 'Esta turma é de Hospital Escola e só aceita alunos com vaga nela e contrato vigente.' },
      { status: 409, statusText: 'Conflict' });
    await mostrar();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('só aceita alunos com vaga nela');
  });

  it('sai da turma depois de confirmar', async () => {
    await abrir();
    botao('Sair da turma').click();
    fixture.detectChanges();
    const dialogo = tela.querySelector('dialog')!;
    expect(dialogo.open).toBeTrue();
    expect(dialogo.textContent).toContain('Sair de Redes A?');
    http.expectNone(api + '/t1/matricula');
    ([...dialogo.querySelectorAll('button')].at(-1) as HTMLButtonElement).click();
    http.expectOne({ method: 'DELETE', url: api + '/t1/matricula' }).flush(null);
    await mostrar();
    painel().flush({ turmas: [], provas: [] });
    await mostrar();
    expect(tela.querySelector('[role=status]')?.textContent).toContain('Você saiu da turma.');
  });

  it('sem rede, avisa e permite tentar de novo', async () => {
    painel().error(new ProgressEvent('error'));
    await mostrar();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('Não foi possível atualizar as turmas.');
    botao('Tentar novamente').click();
    await abrir();
    expect(tela.querySelector('[role=alert]')).toBeNull();
    expect(tela.querySelectorAll('article').length).toBe(1);
  });

  it('se a rede cai depois da matrícula, não repete a entrada ao tentar de novo', async () => {
    await abrir();
    await entrar(convite);
    http.expectOne(api + '/entrar').flush(null);
    await mostrar();
    painel().error(new ProgressEvent('error'));
    await mostrar();
    botao('Tentar novamente').click();
    http.expectNone(api + '/entrar');
    await abrir();
  });
});
