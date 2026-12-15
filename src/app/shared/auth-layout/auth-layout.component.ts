import { Component, inject } from '@angular/core';

import { ThemeService } from './theme.service';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  templateUrl: './auth-layout.component.html',
  styleUrls: ['./auth-layout.component.scss']
})
export class AuthLayoutComponent {
  readonly theme = inject(ThemeService);
}
