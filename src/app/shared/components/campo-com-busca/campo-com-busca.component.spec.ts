import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CampoComBuscaComponent } from './campo-com-busca.component';

describe('CampoComBuscaComponent', () => {
  let fixture: ComponentFixture<CampoComBuscaComponent>;
  const campo = () => (fixture.nativeElement as HTMLElement).querySelector('input')!;
  const digitar = (texto: string) => {
    campo().value = texto;
    campo().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(CampoComBuscaComponent);
    fixture.componentRef.setInput('rotulo', 'Especialidade');
    fixture.componentRef.setInput('todas', 'Todas');
    fixture.componentRef.setInput('opcoes', [{ nome: 'Clínica médica', questoes: 4 }, { nome: 'Cardiologia', questoes: 2 }]);
    fixture.detectChanges();
  });

  it('filtra sem diferenciar acentos e maiúsculas', () => {
    digitar('CLINICA');
    expect(fixture.componentInstance.filtradas().map(o => o.nome)).toEqual(['Clínica médica']);
  });

  it('texto que não virou escolha volta ao valor atual ao sair do campo', () => {
    fixture.componentRef.setInput('valor', 'Cardiologia');
    fixture.detectChanges();
    digitar('xyz');
    campo().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(campo().value).toBe('Cardiologia');
  });

  it('perder o foco ao pressionar uma opção não refaz a lista, e o clique escolhe', () => {
    const avisos: (string | null)[] = [];
    fixture.componentInstance.mudou.subscribe(v => avisos.push(v));
    campo().focus();
    digitar('cardio');
    campo().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    const opcoes = Array.from(document.querySelectorAll<HTMLElement>('mat-option'));
    expect(opcoes.map(o => o.textContent!.trim())).toEqual(['Todas', 'Cardiologia (2)']);
    opcoes[1].click();
    fixture.detectChanges();
    expect(avisos).toEqual(['Cardiologia']);
    expect(campo().getAttribute('aria-expanded')).toBe('false');
  });

  it('avisa só quando a escolha muda, e "Todas" vira null', () => {
    const avisos: (string | null)[] = [];
    fixture.componentInstance.mudou.subscribe(v => avisos.push(v));
    fixture.componentInstance.escolher('');
    fixture.componentInstance.escolher('Cardiologia');
    fixture.componentRef.setInput('valor', 'Cardiologia');
    fixture.componentInstance.escolher('');
    expect(avisos).toEqual(['Cardiologia', null]);
  });
});
