import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ProvaAlternative } from 'src/app/interfaces/prova';
import { Simulado } from 'src/app/interfaces/simulado';
import { SimuladoService } from 'src/app/service/simulado/simulado.service';
import { QuestaoAlternativasComponent } from 'src/app/shared/components/questao-alternativas/questao-alternativas.component';
import { Cronometro } from 'src/app/shared/utils/cronometro';

const ESPERA_RASCUNHO_MS = 1500;

/** Responde um simulado; o gabarito aparece logo depois de finalizar. */
@Component({
  selector: 'app-simulado',
  imports: [RouterLink, MatButtonModule, QuestaoAlternativasComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulado.component.html',
  styleUrl: '../../../features/prova/presentation/responder-prova.component.scss',
})
export class SimuladoComponent {
  private readonly service = inject(SimuladoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly simulado = signal<Simulado | null>(null);
  readonly escolhas = signal<Record<string, ProvaAlternative>>({});
  readonly enviando = signal(false);
  readonly confirmandoEnvio = signal(false);
  readonly rascunhoSalvo = signal(false);
  readonly erro = signal('');
  readonly cronometro = new Cronometro(this.destroyRef, () => this.finalizar(true));

  readonly respondidas = computed(() => Object.keys(this.escolhas()).length);
  readonly emBranco = computed(() => (this.simulado()?.questoes.length ?? 0) - this.respondidas());
  readonly tempoCurto = computed(() => {
    const restante = this.cronometro.restanteMs();
    return restante !== null && restante <= 60_000;
  });

  private esperaRascunho: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.cancelarRascunhoPendente());
    // O id muda sem recriar o componente quando o aluno refaz o simulado.
    this.route.paramMap.subscribe(params => this.carregar(params.get('id')!));
  }

  marcar(id: string, letra: ProvaAlternative): void {
    if (this.simulado()?.finalizado || this.enviando()) return;
    this.escolhas.update(atual => ({ ...atual, [id]: letra }));
    this.confirmandoEnvio.set(false);
    this.agendarRascunho();
  }

  finalizar(tempoEsgotado = false): void {
    const simulado = this.simulado();
    if (!simulado || simulado.finalizado || this.enviando()) return;
    if (!tempoEsgotado && this.emBranco() > 0 && !this.confirmandoEnvio()) {
      this.confirmandoEnvio.set(true);
      return;
    }
    this.cancelarRascunhoPendente();
    this.cronometro.parar();
    this.confirmandoEnvio.set(false);
    this.enviando.set(true);
    this.erro.set('');
    this.service.finalizar(simulado.id, this.escolhas()).subscribe({
      next: finalizado => {
        this.enviando.set(false);
        this.mostrar(finalizado);
      },
      error: err => {
        this.enviando.set(false);
        if (err.status === 409) {
          this.carregar(simulado.id);
        } else {
          this.erro.set(tempoEsgotado
            ? 'O tempo acabou, mas o envio falhou. As respostas salvas serão corrigidas pelo servidor; recarregue a página.'
            : 'Não foi possível finalizar. Confira sua conexão e tente novamente.');
        }
      },
    });
  }

  cancelarEnvio(): void {
    this.confirmandoEnvio.set(false);
  }

  refazer(): void {
    const simulado = this.simulado();
    if (!simulado || this.enviando()) return;
    this.enviando.set(true);
    this.service.refazer(simulado.id).subscribe({
      next: novo => {
        this.enviando.set(false);
        this.router.navigate(['/client/simulados', novo.id]);
      },
      error: () => {
        this.enviando.set(false);
        this.erro.set('Não foi possível refazer este simulado.');
      },
    });
  }

  private carregar(id: string): void {
    this.simulado.set(null);
    this.erro.set('');
    this.service.buscar(id).subscribe({
      next: simulado => this.mostrar(simulado),
      error: () => this.erro.set('Simulado não encontrado.'),
    });
  }

  private mostrar(simulado: Simulado): void {
    const escolhas: Record<string, ProvaAlternative> = {};
    simulado.questoes.forEach(q => {
      if (q.respostaEscolhida) escolhas[q.questao.id] = q.respostaEscolhida;
    });
    this.escolhas.set(escolhas);
    this.rascunhoSalvo.set(!!simulado.rascunhoSalvoEm);
    this.simulado.set(simulado);
    if (simulado.finalizado) {
      this.cronometro.parar();
    } else {
      this.cronometro.iniciar(simulado.prazo, simulado.agora);
    }
  }

  private agendarRascunho(): void {
    const id = this.simulado()?.id;
    if (!id) return;
    this.cancelarRascunhoPendente();
    this.esperaRascunho = setTimeout(() => {
      this.esperaRascunho = null;
      this.service.salvarRascunho(id, this.escolhas()).subscribe({
        next: () => this.rascunhoSalvo.set(true),
        error: () => this.rascunhoSalvo.set(false),
      });
    }, ESPERA_RASCUNHO_MS);
  }

  private cancelarRascunhoPendente(): void {
    if (this.esperaRascunho !== null) {
      clearTimeout(this.esperaRascunho);
      this.esperaRascunho = null;
    }
  }
}
