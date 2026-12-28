import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { RascunhoAutomatico } from 'src/app/features/prova/application/rascunho-automatico';
import { ProvaAlternative } from 'src/app/interfaces/prova';
import { Simulado } from 'src/app/interfaces/simulado';
import { SimuladoService } from 'src/app/service/simulado/simulado.service';
import { BarraResolucaoComponent } from 'src/app/shared/components/barra-resolucao/barra-resolucao.component';
import { QuestaoAlternativasComponent } from 'src/app/shared/components/questao-alternativas/questao-alternativas.component';
import { aoOcultarPagina } from 'src/app/shared/utils/ao-ocultar-pagina';
import { Cronometro } from 'src/app/shared/utils/cronometro';

/** Respostas de um simulado aberto. O rascunho dele pode terminar de salvar depois que a tela já mostra outro. */
interface Tentativa {
  escolhas: Record<string, ProvaAlternative>;
  rascunho: RascunhoAutomatico<{ rascunhoSalvoEm: string }>;
}

/** Responde um simulado; o gabarito aparece logo depois de finalizar. */
@Component({
  selector: 'app-simulado',
  imports: [BarraResolucaoComponent, RouterLink, MatButtonModule, QuestaoAlternativasComponent],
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

  readonly respondendo = computed(() => this.simulado()?.finalizado ? null : this.simulado());
  readonly respondidas = computed(() => Object.keys(this.escolhas()).length);
  readonly emBranco = computed(() => (this.simulado()?.questoes.length ?? 0) - this.respondidas());
  readonly tempoCurto = computed(() => {
    const restante = this.cronometro.restanteMs();
    return restante !== null && restante <= 60_000;
  });

  /** Simulado na tela; null depois de sair. Respostas atrasadas de outro simulado são ignoradas. */
  private id: string | null = null;
  private tentativa: Tentativa | null = null;

  constructor() {
    // O id muda sem recriar o componente quando o aluno refaz o simulado.
    const rota = this.route.paramMap.subscribe(params => this.carregar(params.get('id')!));
    this.destroyRef.onDestroy(() => {
      rota.unsubscribe();
      this.deixarTentativa();
    });
    aoOcultarPagina(this.destroyRef, () => this.tentativa?.rascunho.salvarAgora());
  }

  marcar(id: string, letra: ProvaAlternative): void {
    const tentativa = this.tentativa;
    if (!tentativa || this.simulado()?.finalizado || this.enviando()) return;
    tentativa.escolhas = { ...tentativa.escolhas, [id]: letra };
    this.escolhas.set(tentativa.escolhas);
    this.confirmandoEnvio.set(false);
    tentativa.rascunho.agendar();
  }

  finalizar(tempoEsgotado = false): void {
    const simulado = this.simulado();
    const tentativa = this.tentativa;
    if (!simulado || !tentativa || simulado.finalizado || this.enviando()) return;
    if (!tempoEsgotado && this.emBranco() > 0 && !this.confirmandoEnvio()) {
      this.confirmandoEnvio.set(true);
      return;
    }
    tentativa.rascunho.pausar();
    this.cronometro.parar();
    this.confirmandoEnvio.set(false);
    this.enviando.set(true);
    this.erro.set('');
    this.service.finalizar(simulado.id, tentativa.escolhas).subscribe({
      next: finalizado => {
        if (this.id !== simulado.id) return;
        this.enviando.set(false);
        this.mostrar(finalizado);
      },
      error: err => {
        // Vale mesmo fora da tela: o que ainda não foi salvo precisa chegar ao servidor.
        if (err.status !== 409) tentativa.rascunho.retomar();
        if (this.id !== simulado.id) return;
        this.enviando.set(false);
        if (err.status === 409) {
          this.carregar(simulado.id);
        } else if (tempoEsgotado) {
          this.erro.set('O tempo acabou, mas o envio falhou. As respostas salvas serão corrigidas pelo servidor; '
            + 'recarregue a página em alguns instantes para ver o resultado.');
        } else {
          this.erro.set('Não foi possível finalizar. Confira sua conexão e tente novamente.');
          // O tempo continuou no servidor. Se acabou durante a tentativa, isto já dispara o envio automático.
          this.cronometro.retomar();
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
        if (this.id !== simulado.id) return;
        this.enviando.set(false);
        this.router.navigate(['/client/simulados', novo.id]);
      },
      error: () => {
        if (this.id !== simulado.id) return;
        this.enviando.set(false);
        this.erro.set('Não foi possível refazer este simulado.');
      },
    });
  }

  private carregar(id: string): void {
    this.deixarTentativa();
    this.id = id;
    this.cronometro.parar();
    this.simulado.set(null);
    this.enviando.set(false);
    this.confirmandoEnvio.set(false);
    this.erro.set('');
    this.service.buscar(id).subscribe({
      next: simulado => {
        if (this.id === id) this.mostrar(simulado);
      },
      error: err => {
        if (this.id !== id) return;
        this.erro.set(err.status === 404
          ? 'Simulado não encontrado.'
          : 'Não foi possível abrir este simulado. Confira sua conexão e recarregue a página.');
      },
    });
  }

  /** Salva já o que falta do simulado que sai da tela. */
  private deixarTentativa(): void {
    this.id = null;
    this.tentativa?.rascunho.sair();
    this.tentativa = null;
  }

  private novaTentativa(id: string, escolhas: Record<string, ProvaAlternative>): Tentativa {
    const avisar = (salvo: boolean) => {
      if (this.tentativa === tentativa) this.rascunhoSalvo.set(salvo);
    };
    const tentativa: Tentativa = {
      escolhas,
      rascunho: new RascunhoAutomatico(
        repetindo => this.service.salvarRascunho(id, tentativa.escolhas, repetindo),
        () => avisar(true),
        () => avisar(false),
      ),
    };
    return tentativa;
  }

  private mostrar(simulado: Simulado): void {
    const escolhas: Record<string, ProvaAlternative> = {};
    simulado.questoes.forEach(q => {
      if (q.respostaEscolhida) escolhas[q.questao.id] = q.respostaEscolhida;
    });
    this.escolhas.set(escolhas);
    this.tentativa = simulado.finalizado ? null : this.novaTentativa(simulado.id, escolhas);
    this.rascunhoSalvo.set(!!simulado.rascunhoSalvoEm);
    this.simulado.set(simulado);
    if (simulado.finalizado) {
      this.cronometro.parar();
    } else {
      this.cronometro.iniciar(simulado.prazo, simulado.agora);
    }
  }
}
