import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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

  afterEach(() => http.verify());

  function perfil(rankingOculto: boolean) {
    http.expectOne(`${API}/aluno/perfil`).flush({
      id: 1, registrationNumber: 123, name: 'Ana', phone: '1', email: 'ana@example.org', semester: 1, rankingOculto,
    });
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.privacy input[type=checkbox]') as HTMLInputElement;
  }

  it('should create', () => {
    http.expectOne(`${API}/aluno/perfil`).flush(null);
    expect(component).toBeTruthy();
  });

  it('sai dos rankings e explica o que muda', () => {
    const caixa = perfil(false);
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
    expect(caixa.checked).toBeFalse();
    caixa.click();
    fixture.detectChanges();
    http.expectOne(`${API}/aluno/ranking`).flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(caixa.checked).toBeFalse();
    expect(component.aparecer).toBeFalse();
  });
});
