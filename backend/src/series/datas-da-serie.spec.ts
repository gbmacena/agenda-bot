import { feriado } from '../common/feriados';
import { noBrasil } from '../common/datas';
import { datasDaSerie, periodoNoDia, segundaDe } from './datas-da-serie';

const regra = (
  primeiroDia: string,
  intervaloSemanas: number,
  ate?: string,
) => ({
  primeiroDia,
  intervaloSemanas,
  ate: ate ?? null,
});

describe('datas da repetição', () => {
  it('a cada 2 semanas pela virada do ano, sem o feriado deslocar o ritmo', () => {
    const dias = datasDaSerie(
      regra('2026-12-04', 2),
      '2026-12-04',
      '2027-04-09',
    );

    expect(dias).toEqual([
      '2026-12-04',
      '2026-12-18',
      '2027-01-01',
      '2027-01-15',
      '2027-01-29',
      '2027-02-12',
      '2027-02-26',
      '2027-03-12',
      '2027-03-26',
      '2027-04-09',
    ]);
    expect(dias.filter(feriado)).toEqual(['2027-01-01', '2027-03-26']);
  });

  it('passa por 29 de fevereiro', () => {
    expect(
      datasDaSerie(regra('2028-02-22', 1), '2028-02-22', '2028-03-07'),
    ).toEqual(['2028-02-22', '2028-02-29', '2028-03-07']);
  });

  it('continuar de onde parou dá o mesmo que gerar tudo de uma vez', () => {
    for (const semanas of [1, 2, 3, 4]) {
      const r = regra('2026-12-04', semanas);
      const tudo = datasDaSerie(r, '2026-12-04', '2027-12-31');
      for (const corte of ['2026-12-31', '2027-01-15', '2027-02-28']) {
        expect([
          ...datasDaSerie(r, '2026-12-04', corte),
          ...datasDaSerie(
            r,
            new Date(Date.parse(corte) + 86_400_000).toISOString().slice(0, 10),
            '2027-12-31',
          ),
        ]).toEqual(tudo);
      }
    }
  });

  it('para no último dia, incluído, e não começa antes do primeiro', () => {
    const r = regra('2027-01-08', 1, '2027-01-22');
    expect(datasDaSerie(r, '2026-01-01', '2027-12-31')).toEqual([
      '2027-01-08',
      '2027-01-15',
      '2027-01-22',
    ]);
    expect(datasDaSerie(r, '2027-01-23', '2027-12-31')).toEqual([]);
  });

  it('a hora é a do relógio do Brasil', () => {
    const { inicio, fim } = periodoNoDia(
      { inicioMin: 14 * 60, duracaoMin: 45 },
      '2027-01-15',
    );
    expect(noBrasil(inicio)).toMatchObject({
      dia: '2027-01-15',
      hora: '14:00',
    });
    expect(noBrasil(fim).hora).toBe('14:45');
  });

  it('a semana vai de segunda a domingo', () => {
    expect(segundaDe('2027-01-11')).toBe('2027-01-11');
    expect(segundaDe('2027-01-17')).toBe('2027-01-11');
    expect(segundaDe('2027-01-01')).toBe('2026-12-28');
  });
});
