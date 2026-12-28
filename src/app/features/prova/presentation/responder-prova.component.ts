import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { ProvaAlternative } from 'src/app/interfaces/prova';
import { BarraResolucaoComponent } from 'src/app/shared/components/barra-resolucao/barra-resolucao.component';
import { QuestaoAlternativasComponent } from 'src/app/shared/components/questao-alternativas/questao-alternativas.component';
import { ReportarErroComponent } from 'src/app/features/chamados/presentation/reportar-erro.component';
import { formatarDataHoraLocal } from 'src/app/shared/utils/cronometro';
import { TentativaFachada } from '../application/tentativa.fachada';
import { DenunciaProvaComponent } from './denuncia-prova.component';

@Component({
  selector: 'app-responder-prova',
  imports: [BarraResolucaoComponent, ReportarErroComponent, RouterLink, MatButtonModule, MatIcon, QuestaoAlternativasComponent, DenunciaProvaComponent],
  providers: [TentativaFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './responder-prova.component.html',
  styleUrl: './responder-prova.component.scss',
})
export class ResponderProvaComponent {
  private readonly tentativa = inject(TentativaFachada);
  readonly prova = this.tentativa.prova;
  readonly resultado = this.tentativa.resultado;
  readonly ranking = this.tentativa.ranking;
  readonly escolhas = this.tentativa.escolhas;
  readonly enviando = this.tentativa.enviando;
  readonly iniciando = this.tentativa.iniciando;
  readonly confirmandoEnvio = this.tentativa.confirmandoEnvio;
  readonly rascunhoSalvoEm = this.tentativa.rascunhoSalvoEm;
  readonly erro = this.tentativa.erro;
  readonly podeRepetir = this.tentativa.podeRepetir;
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  readonly cronometro = this.tentativa.cronometro;
  readonly aguardandoInicio = this.tentativa.aguardandoInicio;
  readonly respondidas = this.tentativa.respondidas;
  readonly emBranco = this.tentativa.emBranco;
  readonly tempoCurto = this.tentativa.tempoCurto;
  /** A prova aberta para responder; null na capa e depois da entrega. */
  readonly respondendo = computed(() => this.aguardandoInicio() || this.resultado() ? null : this.prova());
  readonly formatarLiberacao = formatarDataHoraLocal;

  constructor() {
    this.abrir();
  }

  abrir(): void {
    this.tentativa.abrir(this.id);
  }

  iniciar(): void {
    this.tentativa.iniciar();
  }

  marcar(id: string, letra: ProvaAlternative): void {
    this.tentativa.marcar(id, letra);
  }

  enviar(): void {
    this.tentativa.enviar();
  }

  cancelarEnvio(): void {
    this.tentativa.cancelarEnvio();
  }
}
