import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuestaoAlternativasComponent } from './questao-alternativas.component';

describe('QuestaoAlternativasComponent', () => {
  let fixture: ComponentFixture<QuestaoAlternativasComponent>;
  const tela = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(QuestaoAlternativasComponent);
    fixture.componentRef.setInput('questao', { id: 'q1', statement: 'Qual a conduta?', imagens: ['data:image/gif;base64,R0lGODlhAQABAAAAACw='],
      alternativeA: 'Observar', alternativeB: 'Operar', alternativeC: null, alternativeD: null, alternativeE: null });
    fixture.componentRef.setInput('numero', 1);
    fixture.componentRef.setInput('escolha', 'A');
    fixture.detectChanges();
  });

  it('não revela gabarito nem comentário antes da correção', () => {
    expect(tela().querySelector('.alternativa--certa, .alternativa--errada, .gabarito, .comentario')).toBeNull();
  });

  it('ampliar a figura de uma alternativa não marca a resposta', () => {
    const marcadas: string[] = [];
    fixture.componentInstance.marcar.subscribe(letra => marcadas.push(letra));
    fixture.componentRef.setInput('questao', { ...fixture.componentInstance.questao(),
      imagensAlternativas: { B: ['data:image/gif;base64,R0lGODlhAQABAAAAACw='] } });
    fixture.detectChanges();
    const alternativa = tela().querySelectorAll<HTMLElement>('.alternativa')[1];
    alternativa.querySelector<HTMLElement>('.figura')!.click();
    fixture.detectChanges();
    const ampliada = alternativa.querySelector<HTMLElement>('dialog[open] img');
    ampliada!.click();
    expect(marcadas).toEqual([]);
  });

  it('diz em texto qual está certa e qual foi a resposta errada, e a figura continua ampliável', () => {
    fixture.componentRef.setInput('desabilitada', true);
    fixture.componentRef.setInput('correcao', { correctAnswer: 'B', correta: false, comment: 'Porque sim' });
    fixture.detectChanges();
    expect(tela().querySelector('.alternativa--errada')!.textContent).toContain('Sua resposta, incorreta');
    expect(tela().querySelector('.alternativa--certa')!.textContent).toContain('Alternativa correta');
    expect(tela().querySelector('.comentario')!.textContent).toContain('Porque sim');
    expect(tela().querySelector('.figura')!.matches(':disabled')).toBeFalse();
  });
});
