import { ChangeDetectionStrategy, Component, OnInit, signal, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';
import { ProvaResumoDTO } from 'src/app/interfaces/prova';
import { ProvaService } from 'src/app/service/prova/prova.service';
import { formatarDataBr } from 'src/app/shared/utils/date.util';
import { provaStatusClass } from 'src/app/shared/utils/prova.util';

@Component({
  selector: 'app-minhas-provas',
  imports: [RouterModule, MatCardModule, MatIconModule, MatTooltipModule, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './minhas-provas.component.html',
  styleUrls: ['./minhas-provas.component.scss']
})
export class MinhasProvasComponent implements OnInit {
  private readonly provaService = inject(ProvaService);
  private readonly router = inject(Router);

  readonly formatarData = formatarDataBr;
  readonly statusClass = provaStatusClass;

  provas = signal<ProvaResumoDTO[]>([]);
  loading = signal(true);
  toastMessage = signal<string | null>(null);

  private toastTimeout?: ReturnType<typeof setTimeout>;

  readonly publicas: boolean;
  readonly falha = signal(false);
  readonly criandoDesafio = signal(false);

  constructor() {
    const route = inject(ActivatedRoute);

    this.publicas = !!route.snapshot.data['publicas'];
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.falha.set(false);
    this.loading.set(true);
    const lista = this.publicas ? this.provaService.publicas() : this.provaService.getMinhasProvas();
    lista.subscribe({
      next: (provas) => {
        this.provas.set(provas);
        this.loading.set(false);
      },
      error: () => {
        this.falha.set(true);
        this.loading.set(false);
      }
    });
  }

  podeVisualizar(prova: ProvaResumoDTO): boolean {
    return prova.status !== 'Rascunho';
  }

  podeCompartilhar(prova: ProvaResumoDTO): boolean {
    return prova.status === 'Ativo' || prova.status === 'Encerrado';
  }

  compartilhar(prova: ProvaResumoDTO): void {
    if (!this.podeCompartilhar(prova)) {
      return;
    }
    const link = `${window.location.origin}/client/provas/responder/${prova.id}`;
    if (!navigator.clipboard) {
      window.prompt('Copie o link da prova', link);
      return;
    }
    navigator.clipboard.writeText(link).then(
      () => this.mostrarToast('Link da prova copiado para a área de transferência.'),
      () => window.prompt('Copie o link da prova', link),
    );
  }

  /** Sorteia as questões do banco, avisa os amigos e leva o autor direto para responder: o tempo dele já conta. */
  desafioRapido(questoes: 5 | 10): void {
    if (this.criandoDesafio()) return;
    const confirmado = window.confirm(`Sortear ${questoes} questões do banco e desafiar seus amigos? `
      + `Você responde agora, com ${questoes * 2} minutos, e eles têm 7 dias.`);
    if (!confirmado) return;
    this.criandoDesafio.set(true);
    this.provaService.desafioRapido(questoes).subscribe({
      next: (desafio) => {
        this.criandoDesafio.set(false);
        void this.router.navigate(['/client/provas/responder', desafio.id]);
      },
      error: (err) => {
        this.criandoDesafio.set(false);
        this.mostrarToast(err?.error?.message ?? 'Não foi possível criar o desafio.');
      }
    });
  }

  excluir(prova: ProvaResumoDTO): void {
    const confirmado = window.confirm(`Excluir a prova "${prova.titulo}"? Esta ação não pode ser desfeita.`);
    if (!confirmado) {
      return;
    }
    this.provaService.excluirProva(prova.id).subscribe({
      next: () => {
        this.provas.update((lista) => lista.filter((p) => p.id !== prova.id));
        this.mostrarToast('Prova excluída.');
      },
      error: () => {
        this.mostrarToast('Não foi possível excluir a prova.');
      }
    });
  }

  private mostrarToast(mensagem: string): void {
    this.toastMessage.set(mensagem);
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = setTimeout(() => {
      this.toastMessage.set(null);
    }, 3000);
  }
}
