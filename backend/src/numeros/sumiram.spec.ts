import { somarDias } from '../common/datas';
import { sumiu } from './sumiram';

const visitas = ['2026-10-01', '2026-10-21', '2026-11-10', '2026-11-30'];

describe('quem sumiu', () => {
  it('o exemplo do plano: vinha a cada 20 dias e não aparece há 45', () => {
    expect(sumiu(visitas, '2027-01-14')).toEqual({
      ultima: '2026-11-30',
      aCada: 20,
      semVir: 45,
    });
  });

  it('só depois de passar uma vez e meia o costume', () => {
    expect(sumiu(visitas, somarDias('2026-11-30', 30))).toBeNull();
    expect(sumiu(visitas, somarDias('2026-11-30', 31))).not.toBeNull();
  });

  it('quem vem toda semana ganha 7 dias de folga', () => {
    const semanal = ['2027-01-04', '2027-01-11', '2027-01-18'];
    expect(sumiu(semanal, somarDias('2027-01-18', 14))).toBeNull();
    expect(sumiu(semanal, somarDias('2027-01-18', 15))?.aCada).toBe(7);
  });

  it('duas visitas no mesmo dia são uma; com menos de três, não há costume', () => {
    expect(
      sumiu(['2026-10-01', '2026-10-01', '2026-10-21'], '2027-01-14'),
    ).toBeNull();
  });

  it('conta os 5 últimos intervalos; em número par, a média do meio', () => {
    // Intervalos: 100 (fora dos 5), 10, 10, 10, 30, 30
    const dias = [0, 100, 110, 120, 130, 160, 190].map((n) =>
      somarDias('2026-01-01', n),
    );
    expect(sumiu(dias, somarDias('2026-01-01', 230))?.aCada).toBe(10);
    // 10, 30, 30, 15: a média de 15 e 30
    const pares = [0, 10, 40, 70, 85].map((n) => somarDias('2026-01-01', n));
    expect(sumiu(pares, somarDias('2026-01-01', 130))?.aCada).toBe(23);
  });

  it('quem já marcou a volta não sumiu', () => {
    expect(sumiu([...visitas, '2027-01-20'], '2027-01-14')).toBeNull();
  });

  it('há mais de um ano já não é sumiço', () => {
    expect(sumiu(visitas, somarDias('2026-11-30', 365))).not.toBeNull();
    expect(sumiu(visitas, somarDias('2026-11-30', 366))).toBeNull();
  });
});
