import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';
import { User } from 'src/app/interfaces/user';
import { InstalacaoNavegador } from 'src/app/features/app-instalado/infrastructure/instalacao.navegador';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    })
    .compileComponents();

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const itensDoMenu = (role: string, modo: string) => {
    spyOn(TestBed.inject(UserService), 'retornaUsuario').and.returnValue(of({ role } as unknown as User));
    spyOn(TestBed.inject(InstalacaoNavegador), 'modo').and.returnValue(modo as never);
    const tela = TestBed.createComponent(NavbarComponent);
    tela.detectChanges();
    (tela.nativeElement.querySelector('.navbar__navegacao-icon') as HTMLElement).click();
    tela.detectChanges();
    return [...document.querySelectorAll('.mat-mdc-menu-item span span')].map(i => i.textContent?.trim());
  };

  it('reúne no menu da conta tema, notificações, instalar e sair', () => {
    expect(itensDoMenu('STUDENT', 'navegador')).toEqual([jasmine.stringMatching(/^Usar tema/), 'Configurar notificações', 'Ajuda e chamados', 'Instalar app', 'Sair']);
  });

  it('esconde do professor os itens de aluno e o instalar quando não dá para instalar', () => {
    expect(itensDoMenu('PROFESSOR', 'nenhum')).toEqual([jasmine.stringMatching(/^Usar tema/), 'Sair']);
  });
});
