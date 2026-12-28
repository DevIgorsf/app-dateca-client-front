import { textoCorrido } from './texto-corrido';

describe('textoCorrido', () => {
  it('junta as linhas que o PDF quebrou na margem', () => {
    expect(textoCorrido('Paciente do sexo masculino, de meia-idade, vítima de acidente com\n'
      + 'a colisão entre dois caminhões, ficou preso nas ferragens. Usou anti-\ninflamatório.'))
      .toBe('Paciente do sexo masculino, de meia-idade, vítima de acidente com '
        + 'a colisão entre dois caminhões, ficou preso nas ferragens. Usou anti-inflamatório.');
  });

  it('mantém listas, exames, parágrafos e versos curtos', () => {
    const lista = 'Sobre o tratamento da pneumonia adquirida na comunidade, considere:\nI - Amoxicilina é a primeira escolha para o paciente ambulatorial.\n'
      + 'II - Macrolídeo é opção para quem tem alergia a betalactâmico grave.\n\nHb: 10 g/dL\nLeucócitos: 12.000/mm³\nQual a conduta?';
    expect(textoCorrido(lista)).toBe(lista);
    expect(textoCorrido('Um\nDois\nTrês')).toBe('Um\nDois\nTrês');
    expect(textoCorrido(null)).toBe('');
  });
});
