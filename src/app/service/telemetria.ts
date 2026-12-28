import { HttpContextToken, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { ErrorHandler, inject, provideAppInitializer } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, Router } from '@angular/router';
import { defer, finalize, tap } from 'rxjs';
import { environment } from '../../environments/environment';

const api = environment.ApiUrl.replace(/\/$/, '');
const operacao = new HttpContextToken(() => crypto.randomUUID());
type Estado = 'INICIO' | 'SUCESSO' | 'FALHA' | 'REJEICAO' | 'ABANDONO';

export const VERSAO_DO_APP = '2026.12.20';
const LOTE = 20;
const fila: object[] = [];
let espera: ReturnType<typeof setTimeout> | undefined;

/** Manda juntos os sinais dos últimos segundos. Ao sair da página, vai o que estiver na fila. */
export function enviarSinais() {
  clearTimeout(espera);
  espera = undefined;
  while (fila.length) {
    void fetch(api + '/operacao/eventos/lote', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eventos: fila.splice(0, LOTE) }),
      keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    }).catch(() => undefined);
  }
}

function iniciar(etapa: string, id = crypto.randomUUID(), requisicao = crypto.randomUUID(), inicio = performance.now()) {
  function enviar(estado: Estado) {
    const ms = Math.min(3600000, Math.round(performance.now() - inicio));
    fila.push({ app: 'ALUNO', versao: VERSAO_DO_APP, etapa, estado, operacao: id, requisicao, ms });
    if (fila.length >= LOTE) enviarSinais();
    else espera ??= setTimeout(enviarSinais, 2000);
  }
  enviar('INICIO');
  return enviar;
}

function identificar(r: string) {
  if (r === 'POST /login') return 'LOGIN';
  if (/^POST \/prova\/[^/]+\/iniciar$/.test(r)) return 'INICIO';
  if (/^PUT \/prova\/[^/]+\/tentativa\/respostas$/.test(r)) return 'SALVAMENTO';
  if (/^POST \/prova\/[^/]+\/responder$/.test(r)) return 'ENVIO';
  if (/^GET \/prova\/[^/]+\/resultado$/.test(r)) return 'RESULTADO';
  return 'REQUISICAO';
}

export const telemetria: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(api + '/') || !crypto.randomUUID) return next(req);
  const rota = req.url.slice(api.length).split('?')[0];
  if (rota.startsWith('/operacao')) return next(req);
  return defer(() => {
    const id = req.context.get(operacao);
    const chave = crypto.randomUUID();
    const etapa = identificar(req.method + ' ' + rota);
    const inicio = performance.now();
    const enviar = iniciar(etapa, id, chave, inicio);
    let terminou = false;
    return next(req.clone({ setHeaders: { 'X-Request-Id': chave, 'X-Operation-Id': id } })).pipe(
      tap({
        next: evento => {
          if (!(evento instanceof HttpResponse)) return;
          terminou = true;
          const dados = evento.body as { gabaritoDisponivel?: boolean; tentativa?: { rascunhoSalvoEm?: string } } | null;
          if (rota.endsWith('/questoes/aluno') && dados?.tentativa?.rascunhoSalvoEm) {
            iniciar('RETOMADA', id, chave, inicio)('SUCESSO');
          }
          enviar(etapa === 'RESULTADO' && !dados?.gabaritoDisponivel ? 'REJEICAO' : 'SUCESSO');
          if (etapa === 'ENVIO' && dados?.gabaritoDisponivel) iniciar('RESULTADO', id, chave, inicio)('SUCESSO');
        },
        error: erro => {
          terminou = true;
          enviar(erro.status >= 400 && erro.status < 500 && erro.status !== 408 && erro.status !== 429 ? 'REJEICAO' : 'FALHA');
        },
      }),
      finalize(() => { if (!terminou) enviar('ABANDONO'); }),
    );
  });
};

export function falhaInicial() {
  if (typeof crypto.randomUUID !== 'function') return;
  iniciar('CARREGAMENTO')('FALHA');
  enviarSinais();
}

class Erros extends ErrorHandler {
  override handleError(error: unknown) {
    if (typeof crypto.randomUUID === 'function') iniciar('JAVASCRIPT')('FALHA');
    super.handleError(error);
  }
}

export const monitoramento = [
  { provide: ErrorHandler, useClass: Erros },
  provideAppInitializer(() => {
    if (!crypto.randomUUID) return;
    window.addEventListener('error', e => iniciar(e.target === window ? 'JAVASCRIPT' : 'CARREGAMENTO')('FALHA'), true);
    window.addEventListener('pagehide', enviarSinais);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviarSinais(); });
    window.addEventListener('unhandledrejection', () => iniciar('JAVASCRIPT')('FALHA'));
    const ativas = new Map<number, ReturnType<typeof iniciar>>();
    inject(Router).events.subscribe(e => {
      if (e instanceof NavigationStart) ativas.set(e.id, iniciar('NAVEGACAO'));
      if (e instanceof NavigationEnd || e instanceof NavigationError || e instanceof NavigationCancel || e instanceof NavigationSkipped) {
        ativas.get(e.id)?.(e instanceof NavigationEnd ? 'SUCESSO' : e instanceof NavigationError ? 'FALHA' : 'ABANDONO');
        ativas.delete(e.id);
      }
    });
  }),
];
