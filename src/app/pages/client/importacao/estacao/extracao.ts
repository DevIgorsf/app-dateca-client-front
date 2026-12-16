export function separarQuestao(texto: string) {
  const partes = texto
    .trim()
    .replace(/^(?:quest[aã]o\s*\d+\s*[-.:)]?|\d+\s*[-:)]|\d+\.(?=\s))\s*/i, '')
    .split(/(?:^|\n)\s*(?:\(([A-E])\)|([A-E])\s*[).:\-])\s*/i);
  const statement = partes[0].trim();
  const alternatives = [];
  for (let i = 1; i < partes.length; i += 3) {
    const label = (partes[i] || partes[i + 1]).toUpperCase();
    const text = partes[i + 2].trim();
    if (label !== 'ABCDE'[alternatives.length] || !text) return null;
    alternatives.push({ label, text });
  }
  return statement && alternatives.length >= 2 ? { statement, alternatives } : null;
}

export function separarGabarito(texto: string) {
  const respostas = new Map<number, string>();
  const pares = /(\d+)\s*[-–.:)]?\s*(ANULADA|[A-EX])/gi;
  for (const [, numero, resposta] of texto.matchAll(pares)) {
    if (!+numero || respostas.has(+numero)) return null;
    respostas.set(+numero, resposta.length > 1 ? 'X' : resposta.toUpperCase());
  }
  return respostas.size && !texto.replace(pares, '').replace(/[\s,;|]/g, '') ? respostas : null;
}
