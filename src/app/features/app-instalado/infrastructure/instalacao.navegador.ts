import { Injectable, signal } from '@angular/core';

/** O evento que o Chrome e o Edge (Android e computador) disparam quando o site pode ser instalado. */
interface PedidoDeInstalacao extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Como este aparelho instala o app: pelo pedido do navegador, pelo menu Compartilhar do iPhone, ou não instala (ou já instalou). */
export type ModoDeInstalacao = 'navegador' | 'ios' | 'nenhum';

/** Instalação do DATECA como app (PWA) na tela inicial. */
@Injectable({ providedIn: 'root' })
export class InstalacaoNavegador {
  private pedido: PedidoDeInstalacao | null = null;
  private readonly _modo = signal<ModoDeInstalacao>('nenhum');
  readonly modo = this._modo.asReadonly();

  iniciar(janela: Window = window): void {
    if (this.instalado(janela)) return;
    if (this.iphone(janela.navigator)) this._modo.set('ios');
    janela.addEventListener('beforeinstallprompt', evento => {
      evento.preventDefault();
      this.pedido = evento as PedidoDeInstalacao;
      this._modo.set('navegador');
    });
    janela.addEventListener('appinstalled', () => {
      this.pedido = null;
      this._modo.set('nenhum');
    });
  }

  /** Abre o pedido do navegador. @return true se a pessoa instalou */
  async instalar(): Promise<boolean> {
    const pedido = this.pedido;
    if (!pedido) return false;
    this.pedido = null;
    await pedido.prompt();
    const { outcome } = await pedido.userChoice;
    // O pedido só pode ser usado uma vez; o navegador manda outro se a pessoa recusou.
    this._modo.set('nenhum');
    return outcome === 'accepted';
  }

  private instalado(janela: Window): boolean {
    return janela.matchMedia?.('(display-mode: standalone)').matches
      || (janela.navigator as Navigator & { standalone?: boolean }).standalone === true;
  }

  /** No iPhone e no iPad não há pedido do navegador: instala-se pelo menu Compartilhar. */
  private iphone(nav: Navigator): boolean {
    const ua = nav.userAgent;
    return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && nav.maxTouchPoints > 1);
  }
}
