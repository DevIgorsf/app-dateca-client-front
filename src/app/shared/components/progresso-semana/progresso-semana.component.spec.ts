import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MetaSemanal, SequenciaEstudo } from 'src/app/interfaces/progresso';
import { ProgressoSemanaComponent } from './progresso-semana.component';

const meta: MetaSemanal = { questoes: 30, definida: false, feitas: 10, semanaInicio: '2026-12-21', semanaFim: '2026-12-27' };

describe('ProgressoSemanaComponent', () => {
  let fixture: ComponentFixture<ProgressoSemanaComponent>;

  function mostrar(sequencia: SequenciaEstudo): HTMLElement {
    fixture = TestBed.createComponent(ProgressoSemanaComponent);
    fixture.componentRef.setInput('sequencia', sequencia);
    fixture.componentRef.setInput('meta', meta);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('mostra as folgas guardadas e o dia que uma delas cobriu', () => {
    const tela = mostrar({ atual: 9, melhor: 9, estudouHoje: true, ultimoDia: '2026-12-22', folgas: 1,
      folgaUsadaEm: '2026-12-20' });
    expect(tela.querySelector('.sequencia__folga')?.textContent).toContain('Uma folga cobriu 20/12. 1 folga guardada.');
  });

  it('explica como ganhar folga e esconde sem sequência', () => {
    expect(mostrar({ atual: 3, melhor: 3, estudouHoje: false, ultimoDia: '2026-12-21', folgas: 0, folgaUsadaEm: null })
      .querySelector('.sequencia__folga')?.textContent).toContain('A cada 7 dias estudados, você ganha uma folga.');
    expect(mostrar({ atual: 0, melhor: 5, estudouHoje: false, ultimoDia: '2026-12-10', folgas: 0, folgaUsadaEm: null })
      .querySelector('.sequencia__folga')).toBeNull();
  });
});
