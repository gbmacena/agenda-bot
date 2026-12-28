import {
  agoraNoBrasil,
  diaDaSemana,
  diaISO,
  diasEntre,
  instante,
  jaPassou,
  meiaNoiteUTC,
  noBrasil,
  somarDias,
} from './datas';

describe('datas', () => {
  // 22h30 de 30/12 no Brasil, já 31/12 em UTC
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-31T01:30:00Z'));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('usa o dia e a hora do Brasil', () => {
    expect(agoraNoBrasil()).toEqual({
      dia: '2026-12-30',
      hora: '22:30',
      min: 1350,
    });
  });

  it('grava o dia escrito, sem depender do fuso', () => {
    expect(meiaNoiteUTC(diaISO('30/12/2026')).toISOString()).toBe(
      '2026-12-30T00:00:00.000Z',
    );
  });

  it('sabe o que já passou', () => {
    expect(jaPassou('2026-12-30', '08:00')).toBe(true);
    expect(jaPassou('2026-12-30', '22:30')).toBe(true);
    expect(jaPassou('2026-12-30', '22:31')).toBe(false);
    expect(jaPassou('2026-12-31', '08:00')).toBe(false);
    expect(jaPassou('2026-12-29', '23:00')).toBe(true);
  });

  it.each([
    ['2027-01-14', 840, '2027-01-14T17:00:00.000Z'],
    ['2027-01-14', 1440, '2027-01-15T03:00:00.000Z'],
    // Com horário de verão, que o Brasil teve até fevereiro de 2019
    ['2018-12-10', 840, '2018-12-10T16:00:00.000Z'],
    ['2019-02-17', 600, '2019-02-17T13:00:00.000Z'],
  ])('acha o instante de %s, minuto %i', (dia, min, esperado) => {
    expect(instante(dia, min).toISOString()).toBe(esperado);
  });

  it('vai e volta sem perder o minuto', () => {
    expect(noBrasil(instante('2027-02-28', 0))).toEqual({
      dia: '2027-02-28',
      hora: '00:00',
      min: 0,
    });
  });

  it('conta em dias de calendário', () => {
    expect(somarDias('2026-12-25', 14)).toBe('2027-01-08');
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(diasEntre('2026-12-31', '2027-01-04')).toBe(4);
    expect(diaDaSemana('2027-01-14')).toBe(4);
  });
});
