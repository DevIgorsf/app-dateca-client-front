import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ProvaAluno, ProvaAlternative, ProvaRankingDTO, ResultadoProva, TentativaProva } from 'src/app/interfaces/prova';
import { Cronometro } from 'src/app/shared/utils/cronometro';
import { Escolhas, escolhasSalvas } from '../domain/tentativa';
import { TentativaCliente } from '../infrastructure/tentativa.cliente';

/** Espera entre a última marcação e o salvamento do rascunho no servidor. */
const ESPERA_RASCUNHO_MS = 1500;

/**
 * Tentativa do aluno em uma prova: abertura, retomada, rascunho, envio único e resultado.
 * Fornecida pela tela. O servidor decide o prazo, a nota e se ainda aceita respostas.
 */
@Injectable()
export class TentativaFachada {
  private readonly cliente = inject(TentativaCliente);
  private id = '';
  readonly prova = signal<ProvaAluno | null>(null);
  readonly resultado = signal<ResultadoProva | null>(null);
  readonly ranking = signal<ProvaRankingDTO[] | null>(null);
  readonly escolhas = signal<Escolhas>({});
  readonly enviando = signal(false);
  readonly iniciando = signal(false);
  readonly confirmandoEnvio = signal(false);
  readonly rascunhoSalvoEm = signal<string | null>(null);
  readonly erro = signal('');
  readonly cronometro = new Cronometro(inject(DestroyRef), () => this.enviar(true));

  /** Prova com duração ainda não iniciada: mostra a capa com o botão de iniciar. */
  readonly aguardandoInicio = computed(() => {
    const prova = this.prova();
    return !!prova && !prova.tentativa && prova.duracaoMinutos !== null;
  });
  readonly respondidas = computed(() => Object.keys(this.escolhas()).length);
  readonly emBranco = computed(() => (this.prova()?.questoes.length ?? 0) - this.respondidas());
  readonly tempoCurto = computed(() => {
    const restante = this.cronometro.restanteMs();
    return restante !== null && restante <= 60_000;
  });

  private esperaRascunho: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelarRascunhoPendente());
  }

  abrir(id: string): void {
    this.id = id;
    this.cliente.abrir(id).subscribe({
      next: prova => this.mostrar(prova),
      error: err => this.tratarIndisponivel(err.status, err.error?.message),
    });
  }

  iniciar(): void {
    if (this.iniciando()) return;
    this.iniciando.set(true);
    this.cliente.iniciar(this.id).subscribe({
      next: prova => {
        this.iniciando.set(false);
        this.mostrar(prova);
      },
      error: err => {
        this.iniciando.set(false);
        this.tratarIndisponivel(err.status, err.error?.message);
      },
    });
  }

  marcar(id: string, letra: ProvaAlternative): void {
    if (this.resultado() || this.enviando()) return;
    this.escolhas.update(atual => ({ ...atual, [id]: letra }));
    this.confirmandoEnvio.set(false);
    this.agendarRascunho();
  }

  /**
   * @param tempoEsgotado chamado pelo cronômetro: envia sem pedir confirmação, mesmo com questões em branco
   */
  enviar(tempoEsgotado = false): void {
    const prova = this.prova();
    if (!prova || this.enviando() || this.resultado()) return;
    if (!tempoEsgotado && this.emBranco() > 0 && !this.confirmandoEnvio()) {
      this.confirmandoEnvio.set(true);
      return;
    }
    this.cancelarRascunhoPendente();
    this.cronometro.parar();
    this.confirmandoEnvio.set(false);
    this.enviando.set(true);
    this.erro.set('');
    this.cliente.responder(this.id, this.escolhas()).subscribe({
      next: resultado => {
        this.enviando.set(false);
        this.mostrarResultado(resultado);
      },
      error: err => {
        this.enviando.set(false);
        if (err.status === 409) {
          this.buscarResultado('Esta prova não aceita mais respostas.');
        } else if (tempoEsgotado) {
          this.erro.set('O tempo acabou, mas o envio falhou. As respostas salvas serão enviadas pelo servidor; '
            + 'recarregue a página em alguns instantes para ver o resultado.');
        } else {
          this.erro.set('Não foi possível enviar. Confira sua conexão e tente novamente.');
        }
      },
    });
  }

  cancelarEnvio(): void {
    this.confirmandoEnvio.set(false);
  }

  private mostrar(prova: ProvaAluno): void {
    this.prova.set(prova);
    if (prova.tentativa) {
      this.restaurar(prova.tentativa);
      this.cronometro.iniciar(prova.tentativa.prazo, prova.tentativa.agora);
    }
  }

  private restaurar(tentativa: TentativaProva): void {
    this.escolhas.set(escolhasSalvas(tentativa));
    this.rascunhoSalvoEm.set(tentativa.rascunhoSalvoEm);
  }

  private agendarRascunho(): void {
    if (!this.prova()?.tentativa) return;
    this.cancelarRascunhoPendente();
    this.esperaRascunho = setTimeout(() => {
      this.esperaRascunho = null;
      this.cliente.salvarRascunho(this.id, this.escolhas()).subscribe({
        next: tentativa => this.rascunhoSalvoEm.set(tentativa.rascunhoSalvoEm),
        // Sem efeito na prova: o envio manda as respostas de novo. Só o envio automático depende do rascunho.
        error: () => this.rascunhoSalvoEm.set(null),
      });
    }, ESPERA_RASCUNHO_MS);
  }

  private cancelarRascunhoPendente(): void {
    if (this.esperaRascunho !== null) {
      clearTimeout(this.esperaRascunho);
      this.esperaRascunho = null;
    }
  }

  private mostrarResultado(resultado: ResultadoProva): void {
    this.resultado.set(resultado);
    if (resultado.gabaritoDisponivel) {
      this.carregarRanking();
    }
  }

  /** A prova não abre ou não aceita mais envio: talvez o aluno já tenha respondido (ou o tempo acabou). */
  private tratarIndisponivel(status: number, mensagem?: string): void {
    if (status === 409) {
      this.buscarResultado(mensagem || 'Prova encerrada, ainda indisponível ou já respondida.');
    } else {
      this.erro.set('Não foi possível abrir esta prova.');
    }
  }

  private buscarResultado(mensagemSemResultado: string): void {
    this.cronometro.parar();
    this.cliente.resultado(this.id).subscribe({
      next: resultado => this.mostrarResultado(resultado),
      error: () => {
        this.prova.set(null);
        this.erro.set(mensagemSemResultado);
        this.carregarRanking();
      },
    });
  }

  private carregarRanking(): void {
    this.cliente.ranking(this.id).subscribe({
      next: ranking => this.ranking.set(ranking),
      error: () => this.erro.update(msg => (msg + ' Ranking indisponível.').trim()),
    });
  }
}
