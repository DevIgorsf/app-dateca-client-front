import { Notificacao } from 'src/app/interfaces/notificacao';
import { agruparPorDia, haQuantoTempo } from './caixa';

describe('Caixa de notificações', () => {
  const nova = (id: number, data: Date): Notificacao =>
    ({ id, tipo: 'PROVA_PUBLICADA', titulo: 't', mensagem: 'm', link: null, criadaEm: data.toISOString(), lida: false });

  it('separa por dia do calendário e omite grupos vazios', () => {
    const agora = new Date(2026, 11, 16, 8, 0);
    const grupos = agruparPorDia([
      nova(1, new Date(2026, 11, 16, 0, 5)),
      nova(2, new Date(2026, 11, 15, 23, 55)),
      nova(3, new Date(2026, 10, 1)),
    ], agora);
    expect(grupos.map(g => [g.titulo, g.itens.map(n => n.id)])).toEqual([
      ['Hoje', [1]], ['Ontem', [2]], ['Mais antigas', [3]],
    ]);
  });

  it('descreve há quanto tempo', () => {
    const agora = new Date('2026-12-16T12:00:00Z');
    expect(haQuantoTempo('2026-12-16T11:59:40Z', agora)).toBe('agora');
    expect(haQuantoTempo('2026-12-16T11:55:00Z', agora)).toBe('há 5 min');
    expect(haQuantoTempo('2026-12-16T09:00:00Z', agora)).toBe('há 3 h');
    expect(haQuantoTempo('2026-12-14T12:00:00Z', agora)).toBe('há 2 dias');
  });
});
