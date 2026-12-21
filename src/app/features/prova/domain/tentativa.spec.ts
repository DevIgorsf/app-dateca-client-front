import { TentativaProva } from 'src/app/interfaces/prova';
import { escolhasSalvas, esperaParaRepetir, falhaPassageira } from './tentativa';

describe('Regras da tentativa', () => {
  it('monta as escolhas com o que o servidor guardou', () => {
    const respostas = [{ provaQuestaoId: 'q1', respostaEscolhida: 'B' }, { provaQuestaoId: 'q2', respostaEscolhida: 'A' }];
    expect(escolhasSalvas({ respostas } as TentativaProva)).toEqual({ q1: 'B', q2: 'A' });
  });

  it('repete só o que pode dar certo depois', () => {
    expect([0, 408, 429, 500, 503].every(falhaPassageira)).toBeTrue();
    expect([400, 401, 403, 404, 409].some(falhaPassageira)).toBeFalse();
  });

  it('espera cada vez mais, até um minuto', () => {
    expect([1, 2, 3, 4, 5, 20].map(esperaParaRepetir)).toEqual([5_000, 10_000, 20_000, 40_000, 60_000, 60_000]);
  });
});
