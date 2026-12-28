import { EMAIL_DO_CONVITE } from 'src/app/features/instituicao/domain/instituicao';
import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CadastroService } from 'src/app/service/cadastro/cadastro.service';
import { Router, RouterLink } from '@angular/router';
import { telefoneComDdd } from 'src/app/shared/utils/telefone';
import { AuthLayoutComponent } from '../../shared/auth-layout/auth-layout.component';

@Component({
    selector: 'app-signup',
    templateUrl: './signup.component.html',
    styleUrls: ['./signup.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AuthLayoutComponent, RouterLink, FormsModule, ReactiveFormsModule]
})

export class SignupComponent {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly formulario = inject(FormBuilder);
  private readonly cadastroService = inject(CadastroService);
  private readonly router = inject(Router);

  alunoForm: FormGroup;
  enviando = false;
  mostrarSenha = false;
  erroEnvio = '';

  readonly campos = [
    { key: 'name', label: 'Nome completo', placeholder: 'Seu nome completo', type: 'text', autocomplete: 'name', erro: 'Informe seu nome completo.' },
    { key: 'registrationNumber', label: 'Número de matrícula', placeholder: 'Somente números', type: 'text', autocomplete: 'username', erro: 'Informe a matrícula usando apenas números.' },
    { key: 'email', label: 'E-mail institucional', placeholder: 'voce@instituicao.edu.br', type: 'email', autocomplete: 'email', erro: 'Informe um e-mail válido.' },
    { key: 'phone', label: 'Telefone', placeholder: '(00) 00000-0000', type: 'tel', autocomplete: 'tel', erro: 'Informe o telefone com DDD.' },
  ];

  invalido(campo: string) {
    const controle = this.alunoForm.controls[campo];
    return controle.invalid && controle.touched;
  }

  constructor() {
    this.alunoForm = this.formulario.group({
      name: ['', [Validators.required, Validators.pattern(/\S.*\S.*\S/)]],
      registrationNumber: ['', [Validators.required, Validators.pattern(/^[0-9]+$/)]],
      password: ['', [Validators.required, Validators.minLength(12), Validators.pattern(/\S/)]],
      phone: ['', [Validators.required, telefoneComDdd]],
      email: ['', [Validators.required, Validators.email]]
    });
    // Veio do link de um convite: a conta nova precisa do mesmo e-mail para receber o convite.
    const doConvite = sessionStorage.getItem(EMAIL_DO_CONVITE);
    if (doConvite) this.alunoForm.patchValue({ email: doConvite });
  }

  onSubmit() {
    this.alunoForm.markAllAsTouched();
    this.erroEnvio = '';
    if (!this.enviando && this.alunoForm.valid) {
      this.enviando = true;
      this.cadastroService.cadastrar(this.alunoForm.value).subscribe({
        next: () => {
          sessionStorage.removeItem(EMAIL_DO_CONVITE);
          void this.router.navigate(['/login'], { state: { matricula: String(this.alunoForm.value.registrationNumber) } });
        },
        error: (error) => {
          this.changeDetector.markForCheck();
          this.enviando = false;
          this.erroEnvio = error.status === 429 ? 'Muitas tentativas. Aguarde até 15 minutos.'
            : error.status === 409 ? 'Já existe uma conta com esta matrícula. Entre com ela ou recupere a senha.'
            : 'Não foi possível concluir o cadastro. Confira os dados e tente novamente.';
        },
      });
    }
  }

}
