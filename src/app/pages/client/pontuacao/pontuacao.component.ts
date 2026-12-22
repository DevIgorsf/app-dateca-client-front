import { ChangeDetectionStrategy, Component, OnInit, computed, signal, inject } from '@angular/core';

import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { StudentService } from 'src/app/service/student/student.service';
import { FriendDTO, FriendshipService } from 'src/app/service/friendship/friendship.service';
import { buildRankingEntries, entriesDePontos, RankingEntry, RankingResponse } from 'src/app/shared/utils/ranking.util';
import { RankingListComponent } from 'src/app/shared/components/ranking-list/ranking-list.component';
import { RankingSkeletonComponent } from 'src/app/shared/components/ranking-skeleton/ranking-skeleton.component';
import { EmptyStateComponent } from 'src/app/shared/components/empty-state/empty-state.component';
import { MyPositionCardComponent } from 'src/app/shared/components/my-position-card/my-position-card.component';
import { ProgressoService } from 'src/app/service/progresso/progresso.service';
import { LigaDaTurma, MetaDaTurma, RankingDePontos, RankingSemanal } from 'src/app/interfaces/progresso';
import { PlacarDasFaculdadesComponent } from 'src/app/features/faculdade/presentation/placar-das-faculdades.component';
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
    MyPositionCardComponent,
    PlacarDasFaculdadesComponent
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
  /** Professores e administradores não têm ranking semanal, do mês nem liga (só alunos). */
  protected semanaOculta = signal(false);
  protected mySemanaEntry = computed(() => this.semanaEntries().find((entry) => entry.isCurrentUser) ?? null);

  protected mes = signal<RankingDePontos | null>(null);
  protected mesLoading = signal(true);
  protected mesEntries = computed(() => entriesDePontos(this.mes()?.linhas ?? []));

  protected liga = signal<LigaDaTurma | null>(null);
  protected ligaLoading = signal(true);
  protected ligaEntries = computed(() => entriesDePontos(this.liga()?.ranking?.linhas ?? []));
  /** Meta coletiva da turma escolhida na liga. Some se não carregar: a liga continua. */
  protected metaDaTurma = signal<MetaDaTurma | null>(null);
  protected percentualDaMeta = computed(() => {
    const meta = this.metaDaTurma();
    return meta ? Math.min(100, Math.round((meta.feitas / meta.questoes) * 100)) : 0;
  });

  /** Quem saiu dos rankings vê a própria posição, mas os outros não o veem. */
  protected rankingOculto = signal(false);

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

    this.progressoService.rankingMensal().subscribe({
      next: (ranking) => {
        this.mes.set(ranking);
        this.mesLoading.set(false);
      },
      error: () => this.mesLoading.set(false),
    });

    this.carregarLiga();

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
        this.rankingOculto.set(!!student?.rankingOculto);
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

  protected trocarTurma(turma: string): void {
    if (turma && turma !== this.liga()?.turma?.id) this.carregarLiga(turma);
  }

  /** "2026-12-14" → "14/12". */
  protected dia(valor: string): string {
    const [, mes, d] = valor.split('-');
    return `${d}/${mes}`;
  }

  private carregarLiga(turma?: string): void {
    this.ligaLoading.set(true);
    this.progressoService.liga(turma).subscribe({
      next: (liga) => {
        this.liga.set(liga);
        this.ligaLoading.set(false);
        this.carregarMetaDaTurma(liga.turma?.id);
      },
      error: () => {
        this.liga.set(null);
        this.ligaLoading.set(false);
      },
    });
  }

  private carregarMetaDaTurma(turma?: string): void {
    this.metaDaTurma.set(null);
    if (!turma) return;
    this.progressoService.metaDaTurma(turma).subscribe({
      next: (meta) => {
        if (this.liga()?.turma?.id === turma) this.metaDaTurma.set(meta);
      },
      error: () => this.metaDaTurma.set(null),
    });
  }

  private refreshGeralEntries(): void {
    this.geralEntries.set(buildRankingEntries(this.rawGeralRanking, this.currentStudentName));
  }

  private refreshAmigosEntries(): void {
    if (!this.studentLoaded || this.rawFriends === null) {
      return;
    }

    const combined = [
      ...this.rawFriends.filter((friend) => friend.apareceNoRanking !== false)
        .map((friend) => ({ name: friend.name, points: friend.points, voce: false })),
      ...(this.currentStudentName ? [{ name: this.currentStudentName, points: this.currentStudentPoints, voce: true }] : []),
    ].sort((a, b) => b.points - a.points);

    this.amigosEntries.set(buildRankingEntries(combined.map((entry) => ({ student: entry }))));
    this.amigosLoading.set(false);
  }
}
