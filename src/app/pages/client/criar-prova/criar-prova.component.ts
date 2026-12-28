import { ChangeDetectionStrategy, Component, OnInit, signal, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PointsEnum } from 'src/app/interfaces/pointsEnum';
import { BancoParaProva, ProvaDetalheDTO, ProvaForm, ProvaQuestaoForm, ProvaVisibilidade, QuestaoDoBanco, novaQuestaoVazia } from 'src/app/interfaces/prova';
import { FiltroSimulado, OpcaoSimulado } from 'src/app/interfaces/simulado';
import { DISCIPLINAS, ProvaService } from 'src/app/service/prova/prova.service';
import { formatarDataBr } from 'src/app/shared/utils/date.util';
import { provaVisibilidadeLabel } from 'src/app/shared/utils/prova.util';
import { TextoCorridoPipe } from 'src/app/shared/utils/texto-corrido';

const ALTERNATIVAS: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];
const MAX_CAPA_BYTES = 5 * 1024 * 1024;
/** Mesmo limite do servidor (Prova.DURACAO_MAXIMA_MINUTOS). */
const DURACAO_MAXIMA = 600;

/** Recorte do banco na montagem. A situação do simulado não se aplica aqui. */
type FiltroBanco = Omit<FiltroSimulado, 'situacao'>;
type CampoBanco = keyof FiltroBanco;
const FILTRO_VAZIO: FiltroBanco = { disciplina: null, especialidade: null, assunto: null, banca: null, ano: null };
/** Quem depende de quem: trocar a área limpa especialidade e assunto. */
const DEPENDENTES: Partial<Record<CampoBanco, CampoBanco[]>> = {
  disciplina: ['especialidade', 'assunto'], especialidade: ['assunto'],
};

/** O que aparece no cartão de uma questão do banco. */
interface ResumoDoBanco {
  enunciado: string;
  alternativas: (string | null)[];
  origem: string;
}

function origemDe(q: Pick<QuestaoDoBanco, 'banca' | 'ano'>): string {
  return [q.banca, q.ano].filter(v => v !== null && v !== '').join(' · ') || 'Banco DATECA';
}

@Component({
  selector: 'app-criar-prova',
  imports: [TextoCorridoPipe, ReactiveFormsModule, RouterModule, MatCardModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './criar-prova.component.html',
  styleUrls: ['./criar-prova.component.scss']
})
export class CriarProvaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly provaService = inject(ProvaService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly disciplinas = DISCIPLINAS;
  readonly dificuldades = Object.values(PointsEnum);
  readonly alternativas = ALTERNATIVAS;
  readonly formatarDataHora = formatarDataBr;

  currentStep = signal(1);
  maxStepReached = signal(1);
  capaPreview = signal<string | null>(null);
  capaErro = signal<string | null>(null);
  saving = signal(false);
  erroSalvar = signal<string | null>(null);
  editId: string | null = null;

  informacoesForm: FormGroup;
  questoesForm: FormArray;
  configuracaoForm: FormGroup;

  private existente?: ProvaDetalheDTO;

  /** Questões do banco já escolhidas, para mostrar o cartão sem consultar de novo. */
  readonly doBanco = signal<Record<string, ResumoDoBanco>>({});
  readonly bancoAberto = signal(false);
  readonly bancoCarregando = signal(false);
  readonly bancoErro = signal<string | null>(null);
  readonly bancoResultado = signal<BancoParaProva | null>(null);
  readonly bancoItens = signal<QuestaoDoBanco[]>([]);
  bancoFiltro: FiltroBanco = { ...FILTRO_VAZIO };
  bancoTexto = '';
  readonly camposBanco: Array<{ campo: CampoBanco; rotulo: string; lista: 'disciplinas' | 'especialidades' | 'assuntos' | 'bancas' | 'anos' }> = [
    { campo: 'disciplina', rotulo: 'Área', lista: 'disciplinas' },
    { campo: 'especialidade', rotulo: 'Especialidade', lista: 'especialidades' },
    { campo: 'assunto', rotulo: 'Assunto', lista: 'assuntos' },
    { campo: 'banca', rotulo: 'Banca', lista: 'bancas' },
    { campo: 'ano', rotulo: 'Ano', lista: 'anos' },
  ];
  private readonly consultas = new Subject<number>();

  constructor() {
    this.informacoesForm = this.fb.group({
      titulo: ['', Validators.required],
      descricao: [''],
      disciplina: ['', Validators.required],
      dificuldade: [PointsEnum.Regular, Validators.required],
    });

    this.questoesForm = this.fb.array([this.criarQuestaoGroup()]);

    this.configuracaoForm = this.fb.group({
      dataAbertura: [''],
      horaAbertura: [''],
      dataEncerramento: [''],
      maxParticipantes: [null],
      visibilidade: ['AMIGOS' as ProvaVisibilidade, Validators.required],
      duracaoMinutos: [null as number | null, [Validators.min(1), Validators.max(DURACAO_MAXIMA)]],
      gabaritoAoFinal: [false],
    });

    // O desafio público sempre usa o modo prova: o gabarito só sai no encerramento.
    this.configuracaoForm.get('visibilidade')!.valueChanges.pipe(takeUntilDestroyed()).subscribe(v => {
      const modo = this.configuracaoForm.get('gabaritoAoFinal')!;
      if (v === 'TODOS') { modo.setValue(true); modo.disable({ emitEvent: false }); } else { modo.enable({ emitEvent: false }); }
    });

    this.consultas.pipe(
      tap(() => { this.bancoCarregando.set(true); this.bancoErro.set(null); }),
      switchMap(pagina => this.provaService.banco(this.bancoFiltro, this.bancoTexto, pagina).pipe(
        catchError(() => of(null)))),
      takeUntilDestroyed(),
    ).subscribe(resultado => {
      this.bancoCarregando.set(false);
      if (!resultado) { this.bancoErro.set('Não foi possível consultar o banco. Tente novamente.'); return; }
      this.bancoItens.set(resultado.pagina === 0 ? resultado.itens : [...this.bancoItens(), ...resultado.itens]);
      this.bancoResultado.set(resultado);
    });
  }

  ngOnInit(): void {
    this.editId = this.route.snapshot.paramMap.get('id');
    if (this.editId) {
      this.provaService.getProva(this.editId).subscribe({
        next: (prova) => {
          this.existente = prova;
          this.preencherFormulario(prova);
        },
        error: () => {
          this.erroSalvar.set('Não foi possível carregar esta prova.');
        }
      });
    }
  }

  private criarQuestaoGroup(questao?: ProvaQuestaoForm): FormGroup {
    const q = questao ?? novaQuestaoVazia();
    return this.fb.group({
      statement: [q.statement],
      alternativeA: [q.alternativeA],
      alternativeB: [q.alternativeB],
      alternativeC: [q.alternativeC],
      alternativeD: [q.alternativeD],
      alternativeE: [q.alternativeE],
      correctAnswer: [q.correctAnswer],
      comment: [q.comment],
      bancoId: [q.bancoId ?? null],
    });
  }

  ehDoBanco(index: number): boolean {
    return !!this.questoesArray[index].get('bancoId')?.value;
  }

  resumoDoBanco(index: number): ResumoDoBanco | undefined {
    return this.doBanco()[this.questoesArray[index].get('bancoId')?.value];
  }

  get questoesDoBanco(): number {
    return this.questoesArray.filter(q => !!q.get('bancoId')?.value).length;
  }

  get questoesDigitadas(): number {
    return this.questoesPreenchidas - this.questoesDoBanco;
  }

  jaEscolhida(id: string): boolean {
    return this.questoesArray.some(q => q.get('bancoId')?.value === id);
  }

  abrirBanco(): void {
    this.bancoAberto.set(true);
    if (!this.bancoResultado()) this.consultas.next(0);
  }

  filtrarBanco(campo: CampoBanco, valor: string): void {
    this.bancoFiltro = { ...this.bancoFiltro, [campo]: valor || null };
    for (const dependente of DEPENDENTES[campo] ?? []) this.bancoFiltro[dependente] = null;
    this.consultas.next(0);
  }

  buscarNoBanco(texto: string): void {
    this.bancoTexto = texto;
    this.consultas.next(0);
  }

  limparBanco(): void {
    this.bancoFiltro = { ...FILTRO_VAZIO };
    this.bancoTexto = '';
    this.consultas.next(0);
  }

  maisDoBanco(): void {
    const atual = this.bancoResultado();
    if (atual) this.consultas.next(atual.pagina + 1);
  }

  get bancoTemMais(): boolean {
    const atual = this.bancoResultado();
    return !!atual && this.bancoItens().length < atual.total;
  }

  /** A opção escolhida continua na lista mesmo quando os outros filtros a zeram. */
  opcoesDoBanco(campo: CampoBanco, lista: 'disciplinas' | 'especialidades' | 'assuntos' | 'bancas' | 'anos'): OpcaoSimulado[] {
    const opcoes = this.bancoResultado()?.opcoes[lista] ?? [];
    const escolhida = this.bancoFiltro[campo];
    return escolhida && !opcoes.some(o => o.nome === escolhida) ? [{ nome: escolhida, questoes: 0 }, ...opcoes] : opcoes;
  }

  adicionarDoBanco(q: QuestaoDoBanco): void {
    if (this.jaEscolhida(q.id)) return;
    this.doBanco.set({ ...this.doBanco(), [q.id]: { enunciado: q.enunciado, alternativas: q.alternativas, origem: origemDe(q) } });
    const grupo = this.criarQuestaoGroup({ ...novaQuestaoVazia(), bancoId: q.id });
    const vazia = this.questoesArray.findIndex(g => !g.get('bancoId')?.value && !(g.get('statement')?.value ?? '').trim());
    if (vazia >= 0) this.questoesForm.setControl(vazia, grupo); else this.questoesForm.push(grupo);
  }

  private preencherFormulario(prova: ProvaDetalheDTO): void {
    this.informacoesForm.patchValue({
      titulo: prova.titulo,
      descricao: prova.descricao,
      disciplina: prova.disciplina,
      dificuldade: prova.dificuldade,
    });

    this.questoesForm.clear();
    const doBanco: Record<string, ResumoDoBanco> = {};
    for (const q of prova.questoes) {
      if (q.bancoId) doBanco[q.bancoId] = {
        enunciado: q.statement,
        alternativas: [q.alternativeA, q.alternativeB, q.alternativeC, q.alternativeD, q.alternativeE],
        origem: 'Banco DATECA',
      };
    }
    this.doBanco.set(doBanco);
    if (prova.questoes.length === 0) {
      this.questoesForm.push(this.criarQuestaoGroup());
    } else {
      prova.questoes.forEach((questao) => this.questoesForm.push(this.criarQuestaoGroup(questao)));
    }

    this.configuracaoForm.patchValue({
      dataAbertura: prova.dataAbertura,
      horaAbertura: prova.horaAbertura,
      dataEncerramento: prova.dataEncerramento,
      maxParticipantes: prova.maxParticipantes,
      visibilidade: prova.visibilidade,
      duracaoMinutos: prova.duracaoMinutos,
      gabaritoAoFinal: prova.gabaritoAoFinal,
    });

    this.capaPreview.set(prova.capaUrl);
    this.maxStepReached.set(4);
  }

  get questoesArray(): FormGroup[] {
    return this.questoesForm.controls as FormGroup[];
  }

  get questoesPreenchidas(): number {
    return this.questoesArray.filter((q) => !!q.get('bancoId')?.value || (q.get('statement')?.value ?? '').trim().length > 0).length;
  }

  alternativeControl(index: number, letra: string): FormControl {
    return this.questoesArray[index].get('alternative' + letra) as FormControl;
  }

  correctAnswerControl(index: number): FormControl {
    return this.questoesArray[index].get('correctAnswer') as FormControl;
  }

  statementControl(index: number): FormControl {
    return this.questoesArray[index].get('statement') as FormControl;
  }

  commentControl(index: number): FormControl {
    return this.questoesArray[index].get('comment') as FormControl;
  }

  adicionarQuestao(): void {
    this.questoesForm.push(this.criarQuestaoGroup());
  }

  removerQuestao(index: number): void {
    this.questoesForm.removeAt(index);
  }

  onDropCapa(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.lerCapa(file);
    }
  }

  onCapaSelecionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.lerCapa(file);
    }
    input.value = '';
  }

  removerCapa(): void {
    this.capaPreview.set(null);
    this.capaErro.set(null);
  }

  private lerCapa(file: File): void {
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      this.capaErro.set('Envie uma imagem PNG ou JPG.');
      return;
    }
    if (file.size > MAX_CAPA_BYTES) {
      this.capaErro.set('A imagem deve ter até 5MB.');
      return;
    }
    this.capaErro.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      this.capaPreview.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  get step1Valido(): boolean {
    return this.informacoesForm.valid;
  }

  get step2Valido(): boolean {
    return this.questoesArray.some((q) => this.questaoCompleta(q));
  }

  get step3Valido(): boolean {
    return this.datasValidas && this.duracaoValida && this.modoProvaValido && this.desafioValido;
  }

  get desafio(): boolean {
    return this.configuracaoForm.get('visibilidade')?.value === 'TODOS';
  }

  /** O desafio público tem as mesmas condições para todos: só o banco, tempo definido e encerramento. */
  get desafioValido(): boolean {
    const c = this.configuracaoForm;
    return !this.desafio || (this.questoesDigitadas === 0 && !!c.get('duracaoMinutos')?.value && !!c.get('dataEncerramento')?.value);
  }

  get datasValidas(): boolean {
    const abertura = this.configuracaoForm.get('dataAbertura')?.value;
    const encerramento = this.configuracaoForm.get('dataEncerramento')?.value;
    if (abertura && encerramento) {
      return abertura <= encerramento;
    }
    return true;
  }

  get duracaoValida(): boolean {
    return this.configuracaoForm.get('duracaoMinutos')?.valid ?? true;
  }

  /** Sem encerramento, o gabarito do modo prova nunca seria liberado. */
  get modoProvaValido(): boolean {
    return !this.configuracaoForm.get('gabaritoAoFinal')?.value || !!this.configuracaoForm.get('dataEncerramento')?.value;
  }

  get duracaoLabel(): string {
    const minutos = this.configuracaoForm.get('duracaoMinutos')?.value;
    return minutos ? `${minutos} minutos` : 'Sem limite';
  }

  private questaoCompleta(q: FormGroup): boolean {
    const v = q.value;
    if (v.bancoId) return true;
    return !!(v.statement?.trim() && v.alternativeA?.trim() && v.alternativeB?.trim()
      && v.alternativeC?.trim() && v.alternativeD?.trim() && v.alternativeE?.trim() && v.correctAnswer);
  }

  irParaStep(step: number): void {
    if (step <= this.maxStepReached()) {
      this.currentStep.set(step);
    }
  }

  proximoStep(): void {
    if (this.currentStep() === 1 && !this.step1Valido) {
      this.informacoesForm.markAllAsTouched();
      return;
    }
    if (this.currentStep() === 2 && !this.step2Valido) {
      return;
    }
    if (this.currentStep() === 3 && !this.step3Valido) {
      return;
    }
    const proximo = Math.min(4, this.currentStep() + 1);
    this.currentStep.set(proximo);
    this.maxStepReached.set(Math.max(this.maxStepReached(), proximo));
  }

  anteriorStep(): void {
    this.currentStep.set(Math.max(1, this.currentStep() - 1));
  }

  cancelar(): void {
    this.router.navigate(['/client/provas']);
  }

  get prontaParaPublicar(): boolean {
    return this.step1Valido && this.step2Valido && this.step3Valido;
  }

  get visibilidadeLabel(): string {
    return provaVisibilidadeLabel(this.configuracaoForm.get('visibilidade')?.value);
  }

  salvarRascunho(): void {
    this.salvar(true);
  }

  publicar(): void {
    if (!this.prontaParaPublicar) {
      return;
    }
    this.salvar(false);
  }

  private salvar(comoRascunho: boolean): void {
    this.saving.set(true);
    this.erroSalvar.set(null);
    const info = this.informacoesForm.value;
    const config = this.configuracaoForm.getRawValue();
    const questoes: ProvaQuestaoForm[] = this.questoesArray
      .map((q) => q.value as ProvaQuestaoForm)
      .filter((q) => !!q.bancoId || q.statement.trim().length > 0)
      .map((q) => q.bancoId ? { ...novaQuestaoVazia(), correctAnswer: null, comment: null, bancoId: q.bancoId } : q);

    const form: ProvaForm = {
      titulo: info.titulo,
      descricao: info.descricao,
      disciplina: info.disciplina,
      dificuldade: info.dificuldade,
      capaUrl: this.capaPreview(),
      questoes,
      dataAbertura: config.dataAbertura || null,
      horaAbertura: config.horaAbertura || null,
      dataEncerramento: config.dataEncerramento || null,
      maxParticipantes: config.maxParticipantes || null,
      visibilidade: config.visibilidade,
      status: comoRascunho ? 'Rascunho' : null,
      duracaoMinutos: config.duracaoMinutos || null,
      gabaritoAoFinal: !!config.gabaritoAoFinal,
    };

    const resultado$ = this.editId
      ? this.provaService.atualizarProva(this.editId, form)
      : this.provaService.criarProva(form);

    resultado$.subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/client/provas']);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        const mensagem = e.status >= 400 && e.status < 500 ? e.error?.message : null;
        this.erroSalvar.set(mensagem || 'Não foi possível salvar a prova. Tente novamente.');
      }
    });
  }
}
