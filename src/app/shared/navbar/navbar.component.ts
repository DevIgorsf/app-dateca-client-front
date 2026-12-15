import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { UserService } from 'src/app/service/auth/user.service';
import { StudentService } from 'src/app/service/student/student.service';

@Component({
    selector: 'app-navbar',
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class NavbarComponent {
  user$ = this.userService.retornaUsuario();
  readonly nome = this.studentService.nome;

  constructor(
    private userService: UserService, 
    private router: Router,
    private studentService: StudentService
    ) {}

  ngOnInit(): void {
    this.nome.set('');
    this.studentService.getStudent().subscribe({ error: () => this.nome.set('') });
  }

  getFirstName(fullName: string | undefined): string | undefined {
    if (!fullName) return undefined;
    const firstName = fullName.split(' ')[0];
    return firstName;
  }

  logout() {
    this.userService.logout();
    this.router.navigate(['']);
  }

}
