// Service worker só para as notificações no celular (Web Push). Não intercepta requisições nem guarda páginas.
// O servidor envia {titulo, mensagem, link, categoria, tag}; o link é uma rota do próprio app.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', evento => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', evento => {
  let dados = {};
  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = { mensagem: evento.data ? evento.data.text() : '' };
  }
  const link = typeof dados.link === 'string' && dados.link.startsWith('/') && !dados.link.startsWith('//')
    ? dados.link : '/client/dashboard';
  evento.waitUntil(self.registration.showNotification(dados.titulo || 'DATECA', {
    body: dados.mensagem || '',
    tag: dados.tag || undefined,
    icon: '/favicon.ico',
    data: { link },
  }));
});

self.addEventListener('notificationclick', evento => {
  evento.notification.close();
  const destino = new URL(evento.notification.data?.link || '/client/dashboard', self.location.origin).href;
  evento.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const janela of janelas) {
      if (new URL(janela.url).origin !== self.location.origin) continue;
      await janela.focus();
      if ('navigate' in janela) {
        try {
          await janela.navigate(destino);
          return;
        } catch {
          // A janela não é controlada por este service worker: abre outra.
        }
      }
    }
    await self.clients.openWindow(destino);
  })());
});
