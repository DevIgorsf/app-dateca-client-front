import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { DenunciaProvaComponent } from './denuncia-prova.component';

describe('DenunciaProvaComponent', () => {
  let fixture: ComponentFixture<DenunciaProvaComponent>;
  let http: HttpTestingController;
  let tela: HTMLElement;
  const url = `${environment.ApiUrl}/prova/p1/denuncia`;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DenunciaProvaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(DenunciaProvaComponent);
    fixture.componentRef.setInput('prova', 'p1');
    http = TestBed.inject(HttpTestingController);
    tela = fixture.nativeElement;
    await estabilizar();
  });

  afterEach(() => http.verify());

  async function estabilizar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  const botao = (texto: string) =>
    [...tela.querySelectorAll('button')].find(b => b.textContent?.trim() === texto) as HTMLButtonElement;

  async function abrirComMotivo(motivo: string) {
    botao('Denunciar prova').click();
    await estabilizar();
    const select = tela.querySelector('select')!;
    select.selectedIndex = [...select.options].findIndex(o => o.textContent === motivo);
    select.dispatchEvent(new Event('change'));
    await estabilizar();
  }

  it('envia o motivo e confirma', async () => {
    await abrirComMotivo('Propaganda ou spam');
    botao('Enviar denúncia').click();
    const pedido = http.expectOne({ method: 'POST', url });
    expect(pedido.request.body).toEqual({ motivo: 'PROPAGANDA', detalhe: null });
    pedido.flush(null, { status: 201, statusText: 'Created' });
    await estabilizar();
    expect(tela.textContent).toContain('Denúncia enviada');
  });

  it('em Outro motivo, só envia com a descrição', async () => {
    await abrirComMotivo('Outro motivo');
    expect(botao('Enviar denúncia').disabled).toBeTrue();
    const texto = tela.querySelector('textarea')!;
    texto.value = 'Pede dados pessoais';
    texto.dispatchEvent(new Event('input'));
    await estabilizar();
    botao('Enviar denúncia').click();
    http.expectOne({ method: 'POST', url }).flush({ message: 'Conte o que aconteceu.' }, { status: 400, statusText: 'Bad Request' });
    await estabilizar();
    expect(tela.querySelector('[role=alert]')!.textContent).toContain('Conte o que aconteceu.');
  });
});
