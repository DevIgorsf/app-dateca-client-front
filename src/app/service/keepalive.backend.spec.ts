import { FetchBackend, HttpBackend, HttpClient, HttpXhrBackend, provideHttpClient, withXhr } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { EMPTY } from 'rxjs';
import { KeepaliveBackend } from './keepalive.backend';

describe('KeepaliveBackend', () => {
  function enviar(corpo: unknown, keepalive: boolean) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), { provide: HttpBackend, useClass: KeepaliveBackend }],
    });
    const xhr = spyOn(TestBed.inject(HttpXhrBackend), 'handle').and.returnValue(EMPTY);
    const porFetch = spyOn(TestBed.inject(FetchBackend), 'handle').and.returnValue(EMPTY);
    TestBed.inject(HttpClient).put('/x', corpo, { keepalive }).subscribe();
    return [xhr.calls.count(), porFetch.calls.count()];
  }

  it('usa fetch só nos pedidos que precisam sobreviver à página', () => {
    expect(enviar({ a: 1 }, true)).toEqual([0, 1]);
  });

  it('mantém o XMLHttpRequest nos demais', () => {
    expect(enviar({ a: 1 }, false)).toEqual([1, 0]);
  });

  it('mantém o XMLHttpRequest quando o corpo passa do limite do navegador', () => {
    expect(enviar({ a: 'x'.repeat(60_000) }, true)).toEqual([1, 0]);
  });
});
