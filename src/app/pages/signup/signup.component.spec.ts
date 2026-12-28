import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SignupComponent } from './signup.component';

describe('SignupComponent', () => {
  let component: SignupComponent;
  let fixture: ComponentFixture<SignupComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SignupComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(SignupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('recusa nome de uma letra e telefone incompleto', () => {
    const { name, phone } = component.alunoForm.controls;
    for (const [nome, telefone, valido] of [['A', '12', false], ['Ana', '(11) 99999-0000', true], ['Zé da Silva', '+55 11 99999-0000', true]] as const) {
      name.setValue(nome);
      phone.setValue(telefone);
      expect([name.valid, phone.valid]).withContext(nome).toEqual([valido, valido]);
    }
  });

  it('avisa quando a matrícula já tem conta', () => {
    component.alunoForm.setValue({ name: 'Ana Lima', registrationNumber: '123456', password: 'uma-senha-longa', phone: '(11) 99999-0000', email: 'ana@exemplo.test' });
    component.onSubmit();
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/aluno/cadastrar'))
      .flush(null, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Já existe uma conta com esta matrícula.');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
