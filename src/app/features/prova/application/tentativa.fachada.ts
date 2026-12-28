import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ProvaAluno, ProvaAlternative, ProvaRankingDTO, ResultadoProva, TentativaProva } from 'src/app/interfaces/prova';
import { aoOcultarPagina } from 'src/app/shared/utils/ao-ocultar-pagina';
import { Cronometro } from 'src/app/shared/utils/cronometro';
import { Escolhas, escolhasSalvas } from '../domain/tentativa';
import { TentativaCliente } from '../infrastructure/tentativa.cliente';
import { RascunhoAutomatico } from './rascunho-automatico';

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
  /** A prova não abriu por uma falha que pode passar, como a rede: vale tentar de novo. */
  readonly podeRepetir = signal(false);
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

  private readonly rascunho = new RascunhoAutomatico(
    repetindo => this.cliente.salvarRascunho(this.id, this.escolhas(), repetindo),
    tentativa => this.rascunhoSalvoEm.set(tentativa.rascunhoSalvoEm),
    () => this.rascunhoSalvoEm.set(null),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.rascunho.sair());
    aoOcultarPagina(destroyRef, () => this.rascunho.salvarAgora());
  }

  abrir(id: string): void {
    this.id = id;
    this.erro.set('');
    this.podeRepetir.set(false);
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
    if (this.prova()?.tentativa) this.rascunho.agendar();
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
    this.rascunho.pausar();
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
          return;
        }
        this.rascunho.retomar();
        if (tempoEsgotado) {
          this.erro.set('O tempo acabou, mas o envio falhou. As respostas salvas serão enviadas pelo servidor; '
            + 'recarregue a página em alguns instantes para ver o resultado.');
        } else {
          this.erro.set('Não foi possível enviar. Confira sua conexão e tente novamente.');
          // O tempo continuou no servidor. Se acabou durante a tentativa, isto já dispara o envio automático.
          this.cronometro.retomar();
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
    } else if (status === 404) {
      this.erro.set('Esta prova não está mais disponível. Ela pode ter sido excluída por quem a criou.');
    } else {
      this.podeRepetir.set(status !== 403);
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
