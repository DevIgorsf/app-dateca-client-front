import { Component, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CadastroService } from 'src/app/service/cadastro/cadastro.service';
import { Router } from '@angular/router';

@Component({
    selector: 'app-signup',
    templateUrl: './signup.component.html',
    styleUrls: ['./signup.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})

export class SignupComponent {
  alunoForm: FormGroup;
  enviando = false;

  constructor(
    private formulario: FormBuilder,
    private cadastroService: CadastroService,
    private router: Router
    ) {
    this.alunoForm = this.formulario.group({
      name: ['', Validators.required],
      registrationNumber: ['', [Validators.required, Validators.pattern(/^[0-9]+$/)]],
      password: ['', [Validators.required, Validators.minLength(12), Validators.pattern(/\S/)]],
      phone: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit() {
    if (!this.enviando && this.alunoForm.valid) {
      this.enviando = true;
      this.cadastroService.cadastrar(this.alunoForm.value).subscribe({
        next: () => this.router.navigate(['/login']),
        error: () => {
          this.enviando = false;
          alert('Não foi possível concluir o cadastro. Confira os dados e tente novamente.');
        },
      });
    }
  }

}