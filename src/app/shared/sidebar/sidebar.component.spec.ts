import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { User } from 'src/app/interfaces/user';
import { UserService } from 'src/app/service/auth/user.service';
import { localizar } from './itens-do-menu';
import { MenuLateral } from './menu-lateral';
import { SidebarComponent } from './sidebar.component';

describe('SidebarComponent', () => {
  let fixture: ComponentFixture<SidebarComponent>;
  let menu: MenuLateral;
  const tela = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    localStorage.removeItem('sidebar_collapsed');
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    menu = TestBed.inject(MenuLateral);
    fixture = TestBed.createComponent(SidebarComponent);
  });
  afterEach(() => localStorage.removeItem('sidebar_collapsed'));

  it('recolhido, todo link e botão continua com nome acessível', () => {
    menu.celular.set(false);
    menu.recolhido.set(true);
    fixture.detectChanges();
    const itens = [...tela().querySelectorAll('.sidebar__link, .sidebar__toggle')];
    expect(itens.length).toBeGreaterThan(6);
    itens.forEach(i => expect(i.getAttribute('aria-label')).withContext(i.outerHTML.slice(0, 80)).toBeTruthy());
  });

  const nomes = (role: string) => {
    spyOn(TestBed.inject(UserService), 'retornaUsuario').and.returnValue(of({ role } as unknown as User));
    fixture = TestBed.createComponent(SidebarComponent);
    menu.celular.set(false);
    menu.recolhido.set(false);
    fixture.detectChanges();
    return [...tela().querySelectorAll('a.sidebar__link')].map(i => i.getAttribute('aria-label'));
  };

  it('mostra ao aluno estudo, acompanhamento e conta, sem o que é do cabeçalho', () => {
    expect(nomes('STUDENT')).toEqual(['Início', 'Quiz', 'Simulados', 'Caderno de erros', 'Provas disponíveis', 'Minha evolução',
      'Meu progresso', 'Correções', 'Ranking', 'Minhas provas', 'Minhas turmas', 'Amigos', 'Meu plano', 'Perfil', 'Ajuda e reportar problema']);
  });

  it('esconde do professor o que é só do aluno', () => {
    expect(nomes('PROFESSOR')).toEqual(['Início', 'Quiz', 'Provas disponíveis', 'Ranking', 'Minhas provas', 'Amigos', 'Perfil']);
  });

  it('só a administração vê importar prova', () => {
    expect(nomes('ADMIN')).toContain('Importar prova');
  });

  it('localiza a tela derivada no item de origem', () => {
    expect(localizar('/client/provas/responder/1')?.item.rotulo).toBe('Provas disponíveis');
    expect(localizar('/client/provas/editar/1')?.item.rotulo).toBe('Minhas provas');
    expect(localizar('/client/provas')?.item.rotulo).toBe('Minhas provas');
    expect(localizar('/client/caderno/revisar')?.grupo).toBe('Estudar');
    expect(localizar('/client/notificacoes')).toBeNull();
  });

  it('no celular sai da tela e abre como gaveta', () => {
    menu.celular.set(true);
    menu.recolhido.set(true);
    fixture.detectChanges();
    expect(tela().querySelector('aside')).toBeNull();
    menu.alternar();
    fixture.detectChanges();
    expect(tela().querySelector('aside.sidebar--gaveta')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(tela().querySelector('aside')).toBeNull();
    expect(localStorage.getItem('sidebar_collapsed')).toBeNull();
  });
});
