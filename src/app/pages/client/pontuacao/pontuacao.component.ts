import { ChangeDetectionStrategy, Component, OnInit, computed, signal, inject } from '@angular/core';

import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { StudentService } from 'src/app/service/student/student.service';
import { FriendDTO, FriendshipService } from 'src/app/service/friendship/friendship.service';
import { buildRankingEntries, RankingEntry, RankingResponse } from 'src/app/shared/utils/ranking.util';
import { RankingListComponent } from 'src/app/shared/components/ranking-list/ranking-list.component';
import { RankingSkeletonComponent } from 'src/app/shared/components/ranking-skeleton/ranking-skeleton.component';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';
import { MyPositionCardComponent } from 'src/app/shared/components/my-position-card/my-position-card.component';
import { ProgressoService } from 'src/app/service/progresso/progresso.service';
import { RankingSemanal } from 'src/app/interfaces/progresso';
import { getAvatarColor, getInitials } from 'src/app/shared/utils/avatar.util';

const FRIENDS_PAGE_SIZE = 100;

@Component({
    selector: 'app-pontuacao',
    imports: [
    RouterModule,
    MatIconModule,
    MatTabsModule,
    RankingListComponent,
    RankingSkeletonComponent,
    EmptyStateComponent,
    MyPositionCardComponent
],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './pontuacao.component.html',
    styleUrls: ['./pontuacao.component.scss']
})
export class PontuacaoComponent implements OnInit {
  private readonly studentService = inject(StudentService);
  private readonly friendshipService = inject(FriendshipService);
  private readonly progressoService = inject(ProgressoService);

  protected geralEntries = signal<RankingEntry[]>([]);
  protected geralLoading = signal(true);

  protected amigosEntries = signal<RankingEntry[]>([]);
  protected amigosLoading = signal(true);

  protected semanaEntries = signal<RankingEntry[]>([]);
  protected semanaLoading = signal(true);
  protected semana = signal<RankingSemanal | null>(null);
  /** Professores e administradores não têm ranking semanal (só alunos). */
  protected semanaOculta = signal(false);
  protected mySemanaEntry = computed(() => this.semanaEntries().find((entry) => entry.isCurrentUser) ?? null);

  protected myGeralEntry = computed(() => this.geralEntries().find((entry) => entry.isCurrentUser) ?? null);
  protected myAmigosEntry = computed(() => this.amigosEntries().find((entry) => entry.isCurrentUser) ?? null);

  private rawGeralRanking: RankingResponse[] = [];
  private rawFriends: FriendDTO[] | null = null;
  private studentLoaded = false;
  private currentStudentName?: string;
  private currentStudentPoints = 0;

  ngOnInit(): void {
    this.progressoService.rankingSemanal().subscribe({
      next: (ranking) => {
        this.semana.set(ranking);
        this.semanaEntries.set(ranking.linhas.map((linha, index) => ({
          position: linha.posicao,
          name: linha.nome,
          points: linha.acertos,
          initials: getInitials(linha.nome),
          color: getAvatarColor(index),
          isCurrentUser: linha.voce,
        })));
        this.semanaLoading.set(false);
      },
      error: (err) => {
        this.semanaOculta.set(err?.status === 403);
        this.semanaLoading.set(false);
      },
    });

    this.studentService.getRanking().subscribe({
      next: (response) => {
        this.rawGeralRanking = response || [];
        this.refreshGeralEntries();
        this.geralLoading.set(false);
      },
      error: () => {
        this.geralLoading.set(false);
      }
    });

    this.studentService.getStudent().subscribe({
      next: (student) => {
        this.currentStudentName = student?.name;
        this.currentStudentPoints = student?.points ?? 0;
        this.studentLoaded = true;
        this.refreshGeralEntries();
        this.refreshAmigosEntries();
      },
      error: () => {
        this.studentLoaded = true;
        this.refreshAmigosEntries();
      }
    });

    this.friendshipService.getFriends(0, FRIENDS_PAGE_SIZE).subscribe({
      next: (page) => {
        this.rawFriends = page?.content ?? [];
        this.refreshAmigosEntries();
      },
      error: () => {
        this.rawFriends = [];
        this.refreshAmigosEntries();
      }
    });
  }

  /** "2026-12-14" → "14/12". */
  protected dia(valor: string): string {
    const [, mes, d] = valor.split('-');
    return `${d}/${mes}`;
  }

  private refreshGeralEntries(): void {
    this.geralEntries.set(buildRankingEntries(this.rawGeralRanking, this.currentStudentName));
  }

  private refreshAmigosEntries(): void {
    if (!this.studentLoaded || this.rawFriends === null) {
      return;
    }

    const combined = [
      ...this.rawFriends.map((friend) => ({ name: friend.name, points: friend.points })),
      ...(this.currentStudentName ? [{ name: this.currentStudentName, points: this.currentStudentPoints }] : []),
    ].sort((a, b) => b.points - a.points);

    this.amigosEntries.set(buildRankingEntries(combined.map((entry) => ({ student: entry })), this.currentStudentName));
    this.amigosLoading.set(false);
  }
}
