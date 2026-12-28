import { DOCUMENT, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { filter, interval, map } from 'rxjs';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';
import { ChamadosFachada } from '../application/chamados.fachada';
import { STATUS, TEXTO_MAXIMO, rotuloDoMotivo, rotuloDoTipo } from '../domain/chamados';
import { EscolhaDeImagensComponent } from './escolha-de-imagens.component';
import { ImagemDoChamadoComponent } from './imagem-do-chamado.component';

/** Conversa de um chamado. Abrir marca as respostas como lidas. */
@Component({
  selector: 'app-chamado',
  imports: [DatePipe, EscolhaDeImagensComponent, FormsModule, ImagemDoChamadoComponent, RouterLink, TextoCorridoPipe],
  providers: [ChamadosFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chamado.component.html',
  styleUrls: ['./chamados.scss', './chamado.component.scss'],
})
export class ChamadoComponent {
  readonly fachada = inject(ChamadosFachada);
  private readonly rota = inject(ActivatedRoute);

  readonly status = STATUS;
  readonly rotuloDoTipo = rotuloDoTipo;
  readonly rotuloDoMotivo = rotuloDoMotivo;
  readonly maximo = TEXTO_MAXIMO;
  readonly novo = toSignal(this.rota.queryParamMap.pipe(map(p => p.has('novo'))));
  readonly texto = signal('');
  readonly imagens = signal<File[]>([]);
  private id = 0;

  constructor() {
    const documento = inject(DOCUMENT);
    // O aviso de outro chamado pode ser aberto com esta tela já criada.
    this.rota.paramMap.pipe(takeUntilDestroyed()).subscribe(p => {
      this.id = Number(p.get('id'));
      this.fachada.chamado.set(null);
      this.texto.set('');
      this.imagens.set([]);
      this.carregar();
    });
    interval(60_000).pipe(filter(() => documento.visibilityState !== 'hidden' && !!this.fachada.chamado()),
      takeUntilDestroyed()).subscribe(() => void this.fachada.atualizar(this.id));
  }

  carregar() {
    void this.fachada.abrirDetalhe(this.id);
  }

  async enviar(reabrindo: boolean) {
    if (!(await this.fachada.responder(this.id, this.texto().trim(), this.imagens(), reabrindo))) return;
    this.texto.set('');
    this.imagens.set([]);
  }
}
