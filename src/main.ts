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
import { enableProdMode, importProvidersFrom, provideZoneChangeDetection } from '@angular/core';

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
  ],
})
  .catch(err => { falhaInicial(); console.error(err); });
