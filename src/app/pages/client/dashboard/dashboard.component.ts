import { Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { StudentService } from 'src/app/service/student/student.service';
import { CadernoService } from 'src/app/service/caderno/caderno.service';
import { buildRankingEntries, RankingEntry } from 'src/app/shared/utils/ranking.util';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class DashboardComponent implements OnInit {
  rankingStudents: RankingEntry[] = [];
  studentName = '';
  loading = true;
  /** Revisões do caderno de erros vencidas hoje; null enquanto carrega ou para quem não é aluno. */
  revisoesHoje: number | null = null;

  private readonly studentService = inject(StudentService);
  private readonly cadernoService = inject(CadernoService);
  private rawRanking: any[] = [];
  private currentStudentName?: string;

  ngOnInit(): void {
    this.cadernoService.resumo().subscribe({
      next: (resumo) => this.revisoesHoje = resumo.revisoesHoje,
      error: () => this.revisoesHoje = null,
    });

    this.studentService.rankingStudent().subscribe({
      next: (response) => {
        this.rawRanking = response || [];
        this.refreshEntries();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });

    this.studentService.getStudent().subscribe({
      next: (student) => {
        this.currentStudentName = student?.name;
        this.studentName = student?.name?.split(' ')[0] ?? '';
        this.refreshEntries();
      },
      error: () => {}
    });
  }

  get first(): RankingEntry | undefined {
    return this.rankingStudents[0];
  }

  get second(): RankingEntry | undefined {
    return this.rankingStudents[1];
  }

  get third(): RankingEntry | undefined {
    return this.rankingStudents[2];
  }

  get hasPodium(): boolean {
    return this.rankingStudents.length >= 3;
  }

  private refreshEntries(): void {
    this.rankingStudents = buildRankingEntries(this.rawRanking, this.currentStudentName);
  }
}
