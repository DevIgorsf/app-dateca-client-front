import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';
import { PushNavegador } from 'src/app/features/avisos/infrastructure/push.navegador';
import { StudentService } from 'src/app/service/student/student.service';
import { SinoNotificacoesComponent } from '../components/sino-notificacoes/sino-notificacoes.component';
import { InstalacaoNavegador } from 'src/app/features/app-instalado/infrastructure/instalacao.navegador';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatButton } from '@angular/material/button';
import { MatMenuTrigger, MatMenu, MatMenuItem } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';
import { AsyncPipe } from '@angular/common';
import { MenuLateral } from '../sidebar/menu-lateral';
import { localizar } from '../sidebar/itens-do-menu';
import { ThemeService } from '../auth-layout/theme.service';

@Component({
    selector: 'app-navbar',
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, SinoNotificacoesComponent, MatButton, MatMenuTrigger, MatIcon, MatMenu, MatMenuItem, AsyncPipe]
})
export class NavbarComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly push = inject(PushNavegador);
  private readonly studentService = inject(StudentService);

  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly instalacao = inject(InstalacaoNavegador);

  readonly menu = inject(MenuLateral);
  readonly tema = inject(ThemeService);

  private readonly tela = toSignal(this.router.events.pipe(
    filter(e => e instanceof NavigationEnd), startWith(null), map(() => this.telaAtual())), { requireSync: true });

  /** Grupo do menu, item de origem quando a tela é derivada dele, e a página atual. */
  readonly caminho = computed(() => {
    const { url, titulo } = this.tela();
    const local = localizar(url);
    if (!local) return titulo ? { grupo: null, pai: null, pagina: titulo } : null;
    const naRaiz = url === local.item.rota;
    return { grupo: local.grupo, pai: naRaiz || !titulo ? null : local.item, pagina: naRaiz || !titulo ? local.item.rotulo : titulo };
  });
  user$ = this.userService.retornaUsuario();
  readonly nome = this.studentService.nome;

  ngOnInit(): void {
    this.nome.set('');
    this.studentService.getStudent().subscribe({ error: () => this.nome.set('') });
  }

  private telaAtual(): { url: string; titulo: string } {
    let rota = this.router.routerState.snapshot.root;
    while (rota.firstChild) rota = rota.firstChild;
    return { url: this.router.url.split(/[?#]/)[0], titulo: (rota.title ?? '').replace(/^DATECA \| /, '') };
  }

  getFirstName(fullName: string | undefined): string | undefined {
    if (!fullName) return undefined;
    const firstName = fullName.split(' ')[0];
    return firstName;
  }

  async instalar(): Promise<void> {
    if (this.instalacao.modo() === 'ios') {
      this.snackBar.open('Toque em Compartilhar e depois em "Adicionar à Tela de Início".', 'Entendi',
        { duration: 12000, verticalPosition: 'bottom' });
      return;
    }
    await this.instalacao.instalar();
    this.cdr.markForCheck();
  }

  logout() {
    // Quem sai num aparelho compartilhado deixa de receber os avisos nele.
    void this.push.cancelar().catch(() => undefined);
    this.userService.logout();
    this.router.navigate(['']);
  }

}
