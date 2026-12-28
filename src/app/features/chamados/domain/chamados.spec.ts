import { recusaDasImagens, rotaDoProblema } from './chamados';

describe('chamados', () => {
  it('guarda a tela sem parâmetros nem fragmento e ignora a própria ajuda', () => {
    expect(rotaDoProblema('/client/plano?grupo=ABCD#x')).toBe('/client/plano');
    expect(rotaDoProblema('/client/ajuda?tipo=ERRO_QUESTAO')).toBeNull();
    expect(rotaDoProblema('/')).toBeNull();
    expect(rotaDoProblema(undefined)).toBeNull();
  });

  it('recusa formato, tamanho e quantidade fora do limite', () => {
    const imagem = { type: 'image/png', size: 10 };
    expect(recusaDasImagens([imagem, imagem, imagem])).toBe('');
    expect(recusaDasImagens([imagem, imagem, imagem, imagem])).toContain('3 imagens');
    expect(recusaDasImagens([{ type: 'image/gif', size: 1 }])).toContain('PNG');
    expect(recusaDasImagens([{ type: 'image/webp', size: 5 * 1024 * 1024 + 1 }])).toContain('5 MB');
  });
});
