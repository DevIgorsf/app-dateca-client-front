import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { map } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';

@Component({
  selector: 'app-nova-prova',
  imports: [AsyncPipe, RouterModule, MatCardModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nova-prova.component.html',
  styleUrls: ['./nova-prova.component.scss']
})
export class NovaProvaComponent {
  /** A importação fica no painel, que o aluno não acessa. */
  readonly podeImportar$ = inject(UserService).retornaUsuario().pipe(
    map(usuario => usuario.role === 'ADMIN' || usuario.role === 'PROFESSOR'));
}
