import { ChangeDetectorRef, Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { StudentService } from 'src/app/service/student/student.service';
import { CadernoService } from 'src/app/service/caderno/caderno.service';
import { ProgressoService } from 'src/app/service/progresso/progresso.service';
import { Progresso } from 'src/app/interfaces/progresso';
import { buildRankingEntries, RankingEntry, RankingResponse } from 'src/app/shared/utils/ranking.util';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { ProgressoSemanaComponent } from '../../../shared/components/progresso-semana/progresso-semana.component';
import { MatCard, MatCardContent } from '@angular/material/card';
import { PesquisaPilotoComponent } from 'src/app/features/plano/presentation/pesquisa-piloto.component';
import { InstituicaoDaContaComponent } from 'src/app/features/instituicao/presentation/instituicao-da-conta.component';
import { AvisoAoVivoComponent } from 'src/app/features/ao-vivo/presentation/aviso-ao-vivo.component';
import { AvisoDueloComponent } from 'src/app/features/duelo/presentation/aviso-duelo.component';
import { QuestaoDoDiaComponent } from 'src/app/features/questao-do-dia/presentation/questao-do-dia.component';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, MatIcon, ProgressoSemanaComponent, MatCard, MatCardContent, PesquisaPilotoComponent, InstituicaoDaContaComponent, QuestaoDoDiaComponent, AvisoAoVivoComponent, AvisoDueloComponent]
})
export class DashboardComponent implements OnInit {
  private readonly changeDetector = inject(ChangeDetectorRef);
  rankingStudents: RankingEntry[] = [];
  studentName = '';
  loading = true;
  /** Revisões do caderno de erros vencidas hoje; null enquanto carrega ou para quem não é aluno. */
  revisoesHoje: number | null = null;
  /** Sequência e meta da semana; null enquanto carrega ou para quem não é aluno. */
  progresso: Progresso | null = null;

  private readonly studentService = inject(StudentService);
  private readonly cadernoService = inject(CadernoService);
  private readonly progressoService = inject(ProgressoService);
  private rawRanking: RankingResponse[] = [];
  private currentStudentName?: string;

  ngOnInit(): void {
    this.cadernoService.resumo().subscribe({
      next: (resumo) => {
        this.revisoesHoje = resumo.revisoesHoje;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.revisoesHoje = null;
        this.changeDetector.markForCheck();
      },
    });

    this.progressoService.progresso().subscribe({
      next: (progresso) => {
        this.progresso = progresso;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.progresso = null;
        this.changeDetector.markForCheck();
      },
    });

    this.studentService.rankingStudent().subscribe({
      next: (response) => {
        this.changeDetector.markForCheck();
        this.rawRanking = response || [];
        this.refreshEntries();
        this.loading = false;
      },
      error: () => {
        this.changeDetector.markForCheck();
        this.loading = false;
      }
    });

    this.studentService.getStudent().subscribe({
      next: (student) => {
        this.changeDetector.markForCheck();
        this.currentStudentName = student?.name;
        this.studentName = student?.name?.split(' ')[0] ?? '';
        this.refreshEntries();
      },
      error: () => {
        this.changeDetector.markForCheck();}
    });
  }

  get textoNovasConquistas(): string {
    return (this.progresso?.novasConquistas ?? []).map(c => c.titulo).join(', ');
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
