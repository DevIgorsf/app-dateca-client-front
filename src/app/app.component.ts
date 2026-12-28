import { RouterOutlet } from '@angular/router';
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ThemeService } from './shared/auth-layout/theme.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet]
})
export class AppComponent {
  title = 'app-dateca-client-front';
  /** Criado aqui para aplicar o tema em todas as telas. */
  readonly tema = inject(ThemeService);
}
