import { agoraNoBrasil, diaISO, jaPassou, meiaNoiteUTC } from './datas';

describe('datas', () => {
  // 22h30 de 30/12 no Brasil, já 31/12 em UTC
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-31T01:30:00Z'));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('usa o dia e a hora do Brasil', () => {
    expect(agoraNoBrasil()).toEqual({ dia: '2026-12-30', hora: '22:30' });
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
});
