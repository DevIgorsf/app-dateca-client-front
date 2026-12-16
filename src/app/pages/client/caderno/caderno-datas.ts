/** "2026-12-19" → "19/12". */
export function formatarDia(dia: string): string {
  const [, mes, d] = dia.split('-');
  return `${d}/${mes}`;
}

/** Texto da próxima revisão relativo a hoje (yyyy-MM-dd, ambos de Brasília). */
export function quandoRevisar(dia: string, hoje: string): string {
  const diferenca = Math.round((Date.parse(dia) - Date.parse(hoje)) / 86_400_000);
  if (diferenca <= 0) return 'hoje';
  if (diferenca === 1) return 'amanhã';
  return `em ${diferenca} dias (${formatarDia(dia)})`;
}

/** Hoje em Brasília, no formato yyyy-MM-dd. */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
}
