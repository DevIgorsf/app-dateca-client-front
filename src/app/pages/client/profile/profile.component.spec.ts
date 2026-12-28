import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificationService } from 'src/app/service/notification.service';
import { environment } from 'src/environments/environment';

import { ProfileComponent } from './profile.component';

const API = environment.ApiUrl;

describe('ProfileComponent', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    // A seção de notificações tem teste próprio.
    http.match(r => r.url.startsWith(`${API}/notificacoes`));
    http.verify();
  });

  const ufpe = { id: 7, nome: 'Universidade Federal de Pernambuco', sigla: 'UFPE', cidade: 'Recife', uf: 'PE', aprovada: true };

  async function estabilizar() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function semFaculdade() {
    http.expectOne(`${API}/aluno/faculdade`).flush({ faculdade: null });
  }

  function botao(texto: string) {
    return [...fixture.nativeElement.querySelectorAll('.faculdade button') as NodeListOf<HTMLButtonElement>]
      .find(b => b.textContent?.includes(texto)) as HTMLButtonElement;
  }

  function digitar(seletor: string, valor: string) {
    const campo = fixture.nativeElement.querySelector(seletor) as HTMLInputElement | HTMLSelectElement;
    campo.value = valor;
    campo.dispatchEvent(new Event(campo instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  function perfil(rankingOculto: boolean) {
    http.expectOne(`${API}/aluno/perfil`).flush({
      id: 1, registrationNumber: 123, name: 'Ana', phone: '1', email: 'ana@example.org', semester: 1, rankingOculto,
    });
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.privacy input[type=checkbox]') as HTMLInputElement;
  }

  it('should create', () => {
    http.expectOne(`${API}/aluno/perfil`).flush(null);
    semFaculdade();
    expect(component).toBeTruthy();
  });

  it('troca a senha só com a senha atual e explica quando ela não confere', () => {
    perfil(false);
    semFaculdade();
    const avisar = spyOn(TestBed.inject(NotificationService), 'error');
    component.senha.setValue({ atual: '', password: 'nova-senha-segura', confirmation: 'nova-senha-segura' });
    component.alterarSenha();
    http.expectNone(`${API}/professor/updatePassword`);
    component.senha.controls.atual.setValue('senha-antiga');
    component.alterarSenha();
    const pedido = http.expectOne(`${API}/professor/updatePassword`);
    expect(pedido.request.body).toEqual({ senhaAtual: 'senha-antiga', novaSenha: 'nova-senha-segura' });
    pedido.flush(null, { status: 400, statusText: 'Bad Request' });
    expect(avisar.calls.mostRecent().args[0]).toContain('senha atual');
  });

  it('sai dos rankings e explica o que muda', () => {
    const caixa = perfil(false);
    semFaculdade();
    expect(caixa.checked).toBeTrue();
    caixa.click();
    fixture.detectChanges();
    const pedido = http.expectOne({ method: 'PUT', url: `${API}/aluno/ranking` });
    expect(pedido.request.body).toEqual({ aparecer: false });
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(caixa.checked).toBeFalse();
    expect(fixture.nativeElement.querySelector('.privacy').textContent).toContain('Você não aparece para os outros alunos.');
  });

  it('volta a caixa quando a gravação falha', () => {
    const caixa = perfil(true);
    semFaculdade();
    expect(caixa.checked).toBeFalse();
    caixa.click();
    fixture.detectChanges();
    http.expectOne(`${API}/aluno/ranking`).flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(caixa.checked).toBeFalse();
    expect(component.aparecer).toBeFalse();
  });

  it('escolhe a faculdade pela busca e pode trocar', async () => {
    perfil(false);
    semFaculdade();
    await estabilizar();
    digitar('#busca-faculdade', 'recife');
    (fixture.nativeElement.querySelector('form.busca') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const busca = http.expectOne(r => r.url === `${API}/faculdades`);
    expect(busca.request.params.get('busca')).toBe('recife');
    busca.flush([ufpe]);
    await estabilizar();
    expect(fixture.nativeElement.querySelector('.resultados').textContent).toContain('UFPE · Recife/PE');
    botao('Escolher').click();
    const pedido = http.expectOne({ method: 'PUT', url: `${API}/aluno/faculdade` });
    expect(pedido.request.body).toEqual({ faculdade: 7 });
    pedido.flush({ faculdade: ufpe });
    await estabilizar();
    const secao = fixture.nativeElement.querySelector('.faculdade') as HTMLElement;
    expect(secao.querySelector('.atual')?.textContent).toContain('Universidade Federal de Pernambuco');
    expect(secao.textContent).not.toContain('Em análise');
    expect(secao.querySelector('#busca-faculdade')).toBeNull();
    expect(secao.querySelector('[role=status]')?.textContent).toContain('Faculdade salva.');
    botao('Trocar').click();
    await estabilizar();
    expect(secao.querySelector('#busca-faculdade')).not.toBeNull();
  });

  it('sugere a faculdade que não está no catálogo', async () => {
    perfil(false);
    semFaculdade();
    await estabilizar();
    botao('Sugira sua faculdade').click();
    await estabilizar();
    botao('Enviar sugestão').click();
    await estabilizar();
    expect(fixture.nativeElement.querySelector('.faculdade [role=alert]')?.textContent).toContain('Informe o nome');
    digitar('#sugestao-nome', '  Faculdade Nova de Natal ');
    digitar('#sugestao-uf', 'RN');
    botao('Enviar sugestão').click();
    const pedido = http.expectOne({ method: 'PUT', url: `${API}/aluno/faculdade` });
    expect(pedido.request.body).toEqual({ sugestao: { nome: 'Faculdade Nova de Natal', sigla: null, cidade: null, uf: 'RN' } });
    pedido.flush({ faculdade: { id: 9, nome: 'Faculdade Nova de Natal', sigla: null, cidade: null, uf: 'RN', aprovada: false } });
    await estabilizar();
    const secao = fixture.nativeElement.querySelector('.faculdade') as HTMLElement;
    expect(secao.querySelector('.atual')?.textContent).toContain('Em análise');
    expect(secao.querySelector('[role=status]')?.textContent).toContain('quando a equipe do DATECA aprovar');
    expect(secao.querySelector('#sugestao-nome')).toBeNull();
  });

  it('remove a faculdade do perfil', async () => {
    perfil(false);
    http.expectOne(`${API}/aluno/faculdade`).flush({ faculdade: ufpe });
    await estabilizar();
    botao('Remover').click();
    http.expectOne({ method: 'DELETE', url: `${API}/aluno/faculdade` }).flush({ faculdade: null });
    await estabilizar();
    expect(fixture.nativeElement.querySelector('#busca-faculdade')).not.toBeNull();
  });
});
