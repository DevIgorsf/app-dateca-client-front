import { InstalacaoNavegador } from './instalacao.navegador';

describe('InstalacaoNavegador', () => {
  function janelaFalsa(opcoes: { userAgent?: string; standalone?: boolean; touch?: number } = {}) {
    const ouvintes: Record<string, (e: Event) => void> = {};
    const janela = {
      navigator: { userAgent: opcoes.userAgent ?? 'Mozilla/5.0 (Linux; Android 14) Chrome/130', maxTouchPoints: opcoes.touch ?? 5 },
      matchMedia: () => ({ matches: opcoes.standalone ?? false }),
      addEventListener: (tipo: string, f: (e: Event) => void) => { ouvintes[tipo] = f; },
    } as unknown as Window;
    return { janela, disparar: (tipo: string, e: Event) => ouvintes[tipo]?.(e) };
  }

  function pedido(resposta: 'accepted' | 'dismissed') {
    return Object.assign(new Event('beforeinstallprompt'), {
      prompt: jasmine.createSpy('prompt').and.resolveTo(),
      userChoice: Promise.resolve({ outcome: resposta }),
    });
  }

  it('começa sem oferecer instalação e passa a oferecer quando o navegador pede', () => {
    const { janela, disparar } = janelaFalsa();
    const instalacao = new InstalacaoNavegador();
    instalacao.iniciar(janela);
    expect(instalacao.modo()).toBe('nenhum');

    const evento = pedido('accepted');
    spyOn(evento, 'preventDefault');
    disparar('beforeinstallprompt', evento);

    expect(evento.preventDefault).toHaveBeenCalled();
    expect(instalacao.modo()).toBe('navegador');
  });

  it('instala pelo pedido do navegador e deixa de oferecer', async () => {
    const { janela, disparar } = janelaFalsa();
    const instalacao = new InstalacaoNavegador();
    instalacao.iniciar(janela);
    const evento = pedido('accepted');
    disparar('beforeinstallprompt', evento);

    expect(await instalacao.instalar()).toBeTrue();
    expect(evento.prompt).toHaveBeenCalled();
    expect(instalacao.modo()).toBe('nenhum');
  });

  it('informa quando a pessoa recusa', async () => {
    const { janela, disparar } = janelaFalsa();
    const instalacao = new InstalacaoNavegador();
    instalacao.iniciar(janela);
    disparar('beforeinstallprompt', pedido('dismissed'));

    expect(await instalacao.instalar()).toBeFalse();
    expect(instalacao.modo()).toBe('nenhum');
  });

  it('no iPhone oferece o caminho do menu Compartilhar', () => {
    const { janela } = janelaFalsa({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1' });
    const instalacao = new InstalacaoNavegador();
    instalacao.iniciar(janela);
    expect(instalacao.modo()).toBe('ios');
  });

  it('não oferece nada quando já está aberto como app', () => {
    const { janela, disparar } = janelaFalsa({ standalone: true });
    const instalacao = new InstalacaoNavegador();
    instalacao.iniciar(janela);
    disparar('beforeinstallprompt', pedido('accepted'));
    expect(instalacao.modo()).toBe('nenhum');
  });

  it('para de oferecer depois que o app foi instalado', () => {
    const { janela, disparar } = janelaFalsa();
    const instalacao = new InstalacaoNavegador();
    instalacao.iniciar(janela);
    disparar('beforeinstallprompt', pedido('accepted'));
    disparar('appinstalled', new Event('appinstalled'));
    expect(instalacao.modo()).toBe('nenhum');
  });
});
