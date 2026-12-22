import { Injectable, inject, signal } from '@angular/core';
import { PeriodoDoPlacar, PlacarDasFaculdades } from '../domain/faculdade';
import { FaculdadeCliente } from '../infrastructure/faculdade.cliente';

/** Placar faculdade contra faculdade na semana ou no mês. Fornecida pela tela. */
@Injectable()
export class PlacarDasFaculdadesFachada {
  private readonly cliente = inject(FaculdadeCliente);
  readonly periodo = signal<PeriodoDoPlacar>('SEMANA');
  readonly placar = signal<PlacarDasFaculdades | null>(null);
  readonly carregando = signal(false);
  readonly falhou = signal(false);
  private pedido = 0;

  carregar(periodo: PeriodoDoPlacar = this.periodo()) {
    const este = ++this.pedido;
    this.periodo.set(periodo);
    this.carregando.set(true);
    this.falhou.set(false);
    this.cliente.placar(periodo).subscribe({
      next: p => {
        if (este !== this.pedido) return;
        this.placar.set(p);
        this.carregando.set(false);
      },
      error: () => {
        if (este !== this.pedido) return;
        this.placar.set(null);
        this.falhou.set(true);
        this.carregando.set(false);
      },
    });
  }
}
