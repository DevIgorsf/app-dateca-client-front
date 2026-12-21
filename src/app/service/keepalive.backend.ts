import { FetchBackend, HttpBackend, HttpEvent, HttpRequest, HttpXhrBackend } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** O navegador recusa pedidos `keepalive` acima de 64 KiB somados; a folga cobre os sinais de telemetria. */
const LIMITE_BYTES = 48 * 1024;

/**
 * Envia por `fetch` os pedidos `keepalive`, que terminam mesmo se a aba for fechada. O XMLHttpRequest não oferece
 * isso, mas continua nos demais pedidos porque informa o progresso do envio de arquivos.
 */
@Injectable()
export class KeepaliveBackend implements HttpBackend {
  private readonly xhr = inject(HttpXhrBackend);
  private readonly fetch = inject(FetchBackend);

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    if (!req.keepalive) return this.xhr.handle(req);
    const corpo = req.serializeBody();
    const cabe = typeof corpo !== 'string' || new Blob([corpo]).size <= LIMITE_BYTES;
    return cabe ? this.fetch.handle(req) : this.xhr.handle(req);
  }
}
