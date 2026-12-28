import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { RouterOutlet } from '@angular/router';
import { ModoFoco } from '../../shared/modo-foco';

@Component({
    selector: 'app-client',
    templateUrl: './client.component.html',
    styleUrls: ['./client.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SidebarComponent, NavbarComponent, RouterOutlet]
})
export class ClientComponent {
  readonly foco = inject(ModoFoco);
}
