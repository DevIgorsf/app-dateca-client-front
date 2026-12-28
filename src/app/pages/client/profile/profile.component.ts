import { UserService } from 'src/app/service/auth/user.service';
import { Router } from '@angular/router';
import { ChangeDetectorRef, ChangeDetectionStrategy, Component, OnInit, effect, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Student } from 'src/app/interfaces/student';
import { NotificationService } from 'src/app/service/notification.service';
import { StudentService } from 'src/app/service/student/student.service';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { FaculdadeDoPerfilFachada } from 'src/app/features/faculdade/application/faculdade-do-perfil.fachada';
import { Faculdade, UFS, detalheDaFaculdade } from 'src/app/features/faculdade/domain/faculdade';

@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
    styleUrls: ['./profile.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatIcon, FormsModule, ReactiveFormsModule, RouterLink],
    providers: [FaculdadeDoPerfilFachada]
})
export class ProfileComponent implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly service = inject(StudentService);
  private readonly user = inject(UserService);
  private readonly router = inject(Router);
  private readonly feedback = inject(NotificationService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly dados = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    phone: ['', [Validators.required, Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email]],
  });
  readonly senha = this.fb.group({
    atual: ['', Validators.required],
    password: ['', [
      Validators.required, Validators.minLength(12), Validators.pattern(/\S/),
      (control: AbstractControl) => new TextEncoder().encode(control.value).length > 72 ? { longa: true } : null
    ]],
    confirmation: ['', Validators.required],
  }, {
    validators: group => group.get('password')?.value === group.get('confirmation')?.value
      ? null : { diferentes: true }
  });

  readonly camposSenha: { key: 'atual' | 'password' | 'confirmation'; label: string; placeholder: string; visivel: boolean }[] = [
    { key: 'atual', label: 'Senha atual', placeholder: 'Digite a senha que você usa hoje', visivel: false },
    { key: 'password', label: 'Nova senha', placeholder: 'Digite a nova senha', visivel: false },
    { key: 'confirmation', label: 'Confirme a nova senha', placeholder: 'Repita a nova senha', visivel: false }
  ];

  perfil?: Omit<Student, 'id'>;
  carregando = true;
  salvando = false;
  alterando = false;
  /** Se o aluno aparece nos rankings para os outros; null até carregar o perfil. */
  aparecer: boolean | null = null;
  mudandoRanking = false;

  readonly faculdade = inject(FaculdadeDoPerfilFachada);
  readonly trocandoFaculdade = signal(false);
  readonly sugerindo = signal(false);
  readonly ufs = UFS;
  readonly detalhe = detalheDaFaculdade;
  readonly sugestao = this.fb.group({
    nome: ['', [Validators.required, Validators.pattern(/\S.*\S.*\S/), Validators.maxLength(160)]],
    sigla: ['', Validators.maxLength(30)],
    cidade: ['', Validators.maxLength(80)],
    uf: [''],
  });

  constructor() {
    // Depois de escolher, sugerir ou remover, a seção volta a mostrar a faculdade salva.
    effect(() => {
      this.faculdade.escolha();
      this.trocandoFaculdade.set(false);
      this.sugerindo.set(false);
    });
  }

  ngOnInit() {
    this.carregar();
    this.faculdade.carregar();
  }

  escolherFaculdade(opcao: Faculdade) {
    this.faculdade.escolher(opcao);
  }

  sugerirFaculdade() {
    this.sugestao.markAllAsTouched();
    if (this.sugestao.invalid || this.faculdade.salvando()) return;
    const { nome, sigla, cidade, uf } = this.sugestao.getRawValue();
    this.faculdade.sugerir({ nome: nome.trim(), sigla: sigla.trim() || null, cidade: cidade.trim() || null, uf: uf || null });
  }

  carregar() {
    this.carregando = true;
    this.service.getStudent().pipe(finalize(() => {
        this.carregando = false;
        this.changeDetector.markForCheck();
      })).subscribe({
      next: perfil => {
        if (perfil?.registrationNumber != null) this.preencher(perfil);
        if (perfil) this.aparecer = !perfil.rankingOculto;
      },
      error: () => this.perfil = undefined
    });
  }

  private preencher(perfil: Omit<Student, 'id'>) {
    this.perfil = perfil;
    this.dados.reset({ name: perfil.name ?? '', email: perfil.email ?? '', phone: perfil.phone ?? '' });
  }

  salvar() {
    this.dados.markAllAsTouched();
    if (this.perfil?.registrationNumber == null || this.dados.invalid || this.salvando || this.dados.pristine) return;
    this.salvando = true;
    this.service.updateStudent({ ...this.dados.getRawValue(), registrationNumber: this.perfil.registrationNumber })
      .pipe(finalize(() => {
        this.salvando = false;
        this.changeDetector.markForCheck();
      })).subscribe({
        next: perfil => {
          this.preencher(perfil);
          this.feedback.success('Dados atualizados.');
        },
        error: () => this.feedback.error('Não foi possível salvar os dados. Tente novamente.')
      });
  }

  mudarRanking(aparecer: boolean) {
    if (this.mudandoRanking || aparecer === this.aparecer) return;
    // A caixa já mudou na tela; se a gravação falhar, volta ao valor anterior.
    this.mudandoRanking = true;
    this.aparecer = aparecer;
    this.service.aparecerNoRanking(aparecer).pipe(finalize(() => {
        this.mudandoRanking = false;
        this.changeDetector.markForCheck();
      })).subscribe({
        next: () => this.feedback.success(aparecer ? 'Você voltou aos rankings.' : 'Você saiu dos rankings.'),
        error: () => {
          this.aparecer = !aparecer;
          this.feedback.error('Não foi possível mudar sua participação nos rankings. Tente novamente.');
        }
      });
  }

  alterarSenha() {
    this.senha.markAllAsTouched();
    if (this.senha.invalid || this.alterando) return;
    this.alterando = true;
    this.service.updatePassword(this.senha.controls.atual.value, this.senha.controls.password.value)
      .pipe(finalize(() => {
        this.alterando = false;
        this.changeDetector.markForCheck();
      })).subscribe({
        next: () => {
          this.senha.reset();
          this.camposSenha.forEach(campo => campo.visivel = false);
          this.user.logout();
          this.feedback.success('Senha alterada. Entre novamente.');
          void this.router.navigate(['/login']);
        },
        error: erro => this.feedback.error(
          erro.status === 400 ? 'Confira a senha atual. Ela não corresponde à da sua conta.'
            : erro.status === 429 ? 'Muitas tentativas. Aguarde até 15 minutos.'
            : 'Não foi possível alterar a senha. Tente novamente.')
      });
  }
}
