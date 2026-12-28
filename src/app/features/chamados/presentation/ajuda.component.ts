import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { ChamadosFachada } from '../application/chamados.fachada';
import { MOTIVOS, MotivoErro, STATUS, TEXTO_DO_ERRO, TEXTO_MAXIMO, TIPOS, TipoChamado, rotaDoProblema, rotuloDoTipo } from '../domain/chamados';
import { EscolhaDeImagensComponent } from './escolha-de-imagens.component';

/** Um só lugar para reportar erro, problema ou dúvida e acompanhar os chamados. */
@Component({
  selector: 'app-ajuda',
  imports: [DatePipe, EscolhaDeImagensComponent, FormsModule, MatIcon, RouterLink],
  providers: [ChamadosFachada],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ajuda.component.html',
  styleUrls: ['./chamados.scss', './ajuda.component.scss'],
})
export class AjudaComponent {
  readonly fachada = inject(ChamadosFachada);
  private readonly router = inject(Router);

  readonly tipos = TIPOS;
  readonly motivos = MOTIVOS;
  readonly status = STATUS;
  readonly rotuloDoTipo = rotuloDoTipo;

  /** O link pode trazer o tipo, como em ?tipo=PROBLEMA_PLATAFORMA. */
  readonly tipo = signal<TipoChamado | null>(this.tipoDoLink());
  readonly questao = signal('');
  readonly motivo = signal<MotivoErro | ''>('');
  readonly texto = signal('');
  readonly imagens = signal<File[]>([]);
  readonly tecnicos = this.fachada.dadosTecnicos(
    rotaDoProblema(this.router.currentNavigation()?.previousNavigation?.finalUrl?.toString()));

  readonly maximo = computed(() => (this.tipo() === 'ERRO_QUESTAO' ? TEXTO_DO_ERRO : TEXTO_MAXIMO));
  readonly completo = computed(() => !!this.texto().trim() && this.texto().trim().length <= this.maximo()
    && (this.tipo() !== 'ERRO_QUESTAO' || (!!this.questao() && !!this.motivo())));

  constructor() {
    void this.fachada.listar();
    if (this.tipo() === 'ERRO_QUESTAO') void this.fachada.buscarRecentes();
  }

  private tipoDoLink(): TipoChamado | null {
    const tipo = inject(ActivatedRoute).snapshot.queryParamMap.get('tipo');
    return TIPOS.find(t => t.valor === tipo)?.valor ?? null;
  }

  escolher(tipo: TipoChamado) {
    this.tipo.set(tipo);
    if (tipo === 'ERRO_QUESTAO') void this.fachada.buscarRecentes();
  }

  async enviar() {
    const tipo = this.tipo();
    if (!tipo || !this.completo()) return;
    const id = await this.fachada.abrir({
      tipo,
      texto: this.texto().trim(),
      ...(tipo === 'ERRO_QUESTAO' && { questao: this.questao(), motivo: this.motivo() as MotivoErro }),
      ...(tipo === 'PROBLEMA_PLATAFORMA' && { tecnicos: this.tecnicos }),
    }, this.imagens());
    if (id !== null) void this.router.navigate(['/client/ajuda/chamados', id], { queryParams: { novo: 1 } });
  }
}
