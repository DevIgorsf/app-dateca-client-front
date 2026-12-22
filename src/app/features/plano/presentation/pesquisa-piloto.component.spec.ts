import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from 'src/environments/environment';
import { PesquisaPilotoComponent } from './pesquisa-piloto.component';

const url = environment.ApiUrl + '/piloto/pesquisa';
const faixas = [{ id: 1, ordem: 1, rotulo: 'Não pagaria' }, { id: 2, ordem: 2, rotulo: 'Até R$ 19' }];

describe('PesquisaPilotoComponent', () => {
  let fixture: ComponentFixture<PesquisaPilotoComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  async function estabilizar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function abrir(pendente = true) {
    TestBed.configureTestingModule({ imports: [PesquisaPilotoComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(PesquisaPilotoComponent);
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url }).flush({ pendente, faixas: pendente ? faixas : [] });
    await estabilizar();
  }

  beforeEach(() => sessionStorage.removeItem('pesquisaPilotoAdiada'));
  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('pesquisaPilotoAdiada');
  });

  const botao = (texto: string) => [...tela.querySelectorAll('button')].find(b => b.textContent?.trim() === texto) as HTMLButtonElement;

  it('não aparece para quem não tem a pesquisa pendente', async () => {
    await abrir(false);
    expect(tela.querySelector('section')).toBeNull();
  });

  it('envia a faixa escolhida com o comentário', async () => {
    await abrir();
    expect(botao('Enviar').disabled).toBeTrue();
    (tela.querySelectorAll('input[type=radio]')[1] as HTMLInputElement).click();
    const comentario = tela.querySelector('textarea')!;
    comentario.value = '  Mais questões de pediatria ';
    comentario.dispatchEvent(new Event('input'));
    await estabilizar();
    botao('Enviar').click();
    const pedido = http.expectOne({ method: 'POST', url });
    expect(pedido.request.body).toEqual({ faixa: 2, comentario: 'Mais questões de pediatria' });
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await estabilizar();
    expect(tela.querySelector('section')).toBeNull();
    expect(tela.textContent).toContain('Obrigado!');
  });

  it('registra quem prefere não responder', async () => {
    await abrir();
    botao('Prefiro não responder').click();
    const pedido = http.expectOne({ method: 'POST', url });
    expect(pedido.request.body).toEqual({ faixa: null, comentario: null });
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await estabilizar();
    expect(tela.textContent).toContain('não perguntaremos de novo');
  });

  it('adiada, só volta na próxima entrada', async () => {
    await abrir();
    botao('Responder depois').click();
    await estabilizar();
    expect(tela.querySelector('section')).toBeNull();
    const outra = TestBed.createComponent(PesquisaPilotoComponent);
    outra.detectChanges();
    http.expectNone(url);
  });

  it('fecha quando a API diz que já foi respondida', async () => {
    await abrir();
    botao('Prefiro não responder').click();
    http.expectOne({ method: 'POST', url }).flush({ message: 'Você já respondeu a pesquisa. Obrigado!' }, { status: 409, statusText: 'Conflict' });
    await estabilizar();
    expect(tela.querySelector('section')).toBeNull();
    expect(tela.textContent).toContain('Você já respondeu');
  });
});
