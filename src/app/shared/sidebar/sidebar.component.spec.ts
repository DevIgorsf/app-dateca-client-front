import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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

  it('não repete os itens que ficam no menu da conta', () => {
    menu.celular.set(false);
    menu.recolhido.set(false);
    fixture.detectChanges();
    const nomes = [...tela().querySelectorAll('.sidebar__link')].map(i => i.getAttribute('aria-label'));
    ['Perfil', 'Meu progresso', 'Minha evolução', 'Meu plano', 'Instalar app', 'Sair'].forEach(n => expect(nomes).not.toContain(n));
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
