import { Injectable } from '@angular/core';
import { InscricaoDoNavegador, chaveEmBytes } from '../domain/avisos';

/** Service worker do app (cache do app instalado e push), servido na raiz (ver angular.json e src/sw-app.js). */
export const SERVICE_WORKER = '/sw-app.js';

/** As APIs de push do navegador: permissão, service worker e inscrição. */
@Injectable({ providedIn: 'root' })
export class PushNavegador {
  suportado(): boolean {
    return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
      && 'Notification' in window;
  }

  permissao(): NotificationPermission {
    return this.suportado() ? Notification.permission : 'denied';
  }

  /** Inscrição atual deste aparelho, sem pedir permissão. */
  async atual(): Promise<InscricaoDoNavegador | null> {
    if (!this.suportado()) return null;
    const registro = await navigator.serviceWorker.getRegistration(SERVICE_WORKER);
    const inscricao = await registro?.pushManager.getSubscription();
    return inscricao ? this.converter(inscricao) : null;
  }

  /** Pede a permissão e inscreve o aparelho. Nula se a pessoa negar. */
  async inscrever(chave: string): Promise<InscricaoDoNavegador | null> {
    if (!this.suportado()) return null;
    if ((await Notification.requestPermission()) !== 'granted') return null;
    const registro = await navigator.serviceWorker.register(SERVICE_WORKER, { scope: '/' });
    await navigator.serviceWorker.ready;
    const existente = await registro.pushManager.getSubscription();
    const inscricao = existente ?? await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: chaveEmBytes(chave),
    });
    return this.converter(inscricao);
  }

  /** Cancela a inscrição deste aparelho. @return o endereço cancelado, ou nulo se não havia */
  async cancelar(): Promise<string | null> {
    if (!this.suportado()) return null;
    const registro = await navigator.serviceWorker.getRegistration(SERVICE_WORKER);
    const inscricao = await registro?.pushManager.getSubscription();
    if (!inscricao) return null;
    await inscricao.unsubscribe();
    return inscricao.endpoint;
  }

  private converter(inscricao: PushSubscription): InscricaoDoNavegador {
    const json = inscricao.toJSON();
    return { endpoint: inscricao.endpoint, keys: { p256dh: json.keys?.['p256dh'] ?? '', auth: json.keys?.['auth'] ?? '' } };
  }
}
