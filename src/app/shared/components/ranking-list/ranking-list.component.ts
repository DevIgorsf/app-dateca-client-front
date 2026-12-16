import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { MatCardModule } from '@angular/material/card';
import { RankingEntry } from 'src/app/shared/utils/ranking.util';

@Component({
    selector: 'app-ranking-list',
    imports: [MatCardModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './ranking-list.component.html',
    styleUrls: ['./ranking-list.component.scss']
})
export class RankingListComponent {
  /** Unidade mostrada depois do número (ex.: \"acertos\" no ranking semanal). */
  unidade = input('pts');
  entries = input<RankingEntry[]>([]);
  emptyMessage = input('Nenhum participante no ranking ainda.');

  protected first = computed(() => this.entries()[0]);
  protected second = computed(() => this.entries()[1]);
  protected third = computed(() => this.entries()[2]);
  protected hasPodium = computed(() => this.entries().length >= 3);
}
