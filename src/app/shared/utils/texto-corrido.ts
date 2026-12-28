import { Pipe, PipeTransform } from '@angular/core';

/** Marcador de lista, item numerado ou alternativa: a linha começa ali de propósito. */
const ITEM = /^\s*(?:[-–—•*▪]|\(?(?:\d{1,2}|[a-zA-Z]|[IVX]+)[).]\s|[IVX]+\s*[-–—])/;

/**
 * Junta as linhas que o PDF quebrou na margem. A quebra continua quando a linha era curta, terminou em dois-pontos
 * ou a seguinte começa um item. Assim listas e resultados de exame mantêm a forma.
 */
export function textoCorrido(texto: string | null | undefined): string {
  if (!texto) return '';
  const linhas = texto.replace(/\r\n?/g, '\n').split('\n').map(l => l.trimEnd());
  const larga = Math.max(...linhas.map(l => l.length)) * 0.75;
  if (larga < 45) return texto;
  return linhas.reduce((junto, linha, i) => {
    const anterior = linhas[i - 1];
    const quebraDoPdf = linha.trim() && anterior.length >= larga && !anterior.endsWith(':') && !ITEM.test(linha);
    if (!quebraDoPdf) return junto + '\n' + linha;
    return junto + (/\p{L}-$/u.test(anterior) ? '' : ' ') + linha.trimStart();
  });
}

@Pipe({ name: 'textoCorrido' })
export class TextoCorridoPipe implements PipeTransform {
  transform = textoCorrido;
}
