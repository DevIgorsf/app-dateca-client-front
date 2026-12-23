import { bootstrapApplication } from '@angular/platform-browser';
import { monitoramento, telemetria } from './app/service/telemetria';
import { HttpBackend, provideHttpClient, withInterceptors, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { KeepaliveBackend } from './app/service/keepalive.backend';
import { AppComponent } from './app/app.component';
import { AppRoutingModule } from './app/app-routing.module';
import { AuthModule } from './app/service/auth/auth.module';

import { environment } from './environments/environment';
import { falhaInicial } from './app/service/telemetria';
import { enableProdMode, importProvidersFrom, inject, isDevMode, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { AtualizacaoDoApp } from './app/features/app-instalado/infrastructure/atualizacao';
import { InstalacaoNavegador } from './app/features/app-instalado/infrastructure/instalacao.navegador';

if (environment.production) {
  enableProdMode();
}

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),
    provideAnimations(),
    importProvidersFrom(AppRoutingModule, AuthModule),
    ...monitoramento, provideHttpClient(withXhr(), withInterceptors([telemetria]), withInterceptorsFromDi()),
    { provide: HttpBackend, useClass: KeepaliveBackend },
    // App instalável (PWA): o mesmo service worker das notificações, com o cache do Angular. Ver src/sw-app.js.
    provideServiceWorker('sw-app.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:30000' }),
    provideAppInitializer(() => {
      inject(InstalacaoNavegador).iniciar();
      inject(AtualizacaoDoApp).iniciar();
    }),
  ],
})
  .catch(err => { falhaInicial(); console.error(err); });
