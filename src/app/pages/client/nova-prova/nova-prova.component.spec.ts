import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { UserService } from 'src/app/service/auth/user.service';
import { NovaProvaComponent } from './nova-prova.component';

describe('NovaProvaComponent', () => {
  for (const [role, cartoes] of [['STUDENT', 1], ['PROFESSOR', 2], ['ADMIN', 2]] as const) {
    it(`${role} vê ${cartoes} opção(ões)`, () => {
      TestBed.configureTestingModule({
        imports: [NovaProvaComponent],
        providers: [provideRouter([]), { provide: UserService, useValue: { retornaUsuario: () => of({ role }) } }],
      });
      const fixture = TestBed.createComponent(NovaProvaComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('.option-card').length).toBe(cartoes);
    });
  }
});
