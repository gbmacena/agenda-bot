import { somarDias } from './datas';
import { feriado, pascoa } from './feriados';

describe('feriados', () => {
  // Lista fixa, publicada nos calendários oficiais: não sai da conta testada
  it.each([
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    [2029, '2029-04-01'],
    [2030, '2030-04-21'],
    [2031, '2031-04-13'],
    [2032, '2032-03-28'],
    [2033, '2033-04-17'],
    [2034, '2034-04-09'],
    [2035, '2035-03-25'],
  ])('acha a Páscoa de %i', (ano, dia) => {
    expect(pascoa(ano)).toBe(dia);
    expect(feriado(somarDias(dia, -2))).toBe('Sexta-feira Santa');
  });

  it('conhece os dez feriados nacionais de 2027, e só eles', () => {
    const dias = Array.from({ length: 365 }, (_, i) =>
      somarDias('2027-01-01', i),
    );
    expect(dias.filter(feriado)).toEqual([
      '2027-01-01',
      '2027-03-26',
      '2027-04-21',
      '2027-05-01',
      '2027-09-07',
      '2027-10-12',
      '2027-11-02',
      '2027-11-15',
      '2027-11-20',
      '2027-12-25',
    ]);
  });

  it('20 de novembro só é nacional a partir de 2024', () => {
    expect(feriado('2023-11-20')).toBeNull();
    expect(feriado('2024-11-20')).toBe('Consciência Negra');
  });
});
