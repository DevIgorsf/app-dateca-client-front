import { separarGabarito, separarQuestao } from './extracao';

describe('Cadastro assistido', () => {
  it('mantém números do enunciado e aceita diferentes marcadores', () => {
    const q = separarQuestao('Questão 12\n120 pessoas\n(A) Um\ntexto\nB. Outro');
    expect(q?.statement).toBe('120 pessoas');
    expect(q?.alternatives).toEqual([
      { label: 'A', text: 'Um\ntexto' },
      { label: 'B', text: 'Outro' },
    ]);
  });

  it('não descarta uma alternativa ausente nem importa duas questões juntas', () => {
    expect(separarQuestao('Texto\nA) Um\nC) Outro')).toBeNull();
    expect(separarQuestao('Texto\nA) Um\nB) Outro\nA) Dois\nB) Três')).toBeNull();
  });

  it('trata anulação e rejeita duplicatas ou texto residual', () => {
    expect([...separarGabarito('01-B 02 Anulada; 3 x')!]).toEqual([
      [1, 'B'],
      [2, 'X'],
      [3, 'X'],
    ]);
    expect(separarGabarito('01 A 1 B')).toBeNull();
    expect(separarGabarito('01 A 2 Z')).toBeNull();
  });
});
