import { ValidationService } from './validation.service';

describe('ValidationService', () => {
  const service = new ValidationService();

  it.each([
    ['30', 30],
    ['30m', 30],
    ['45 min', 45],
    ['90 minutos', 90],
    ['1h', 60],
    ['1 hora', 60],
    ['2 horas', 120],
    ['1h30', 90],
    ['1H30M', 90],
    ['1h 30min', 90],
    ['10h', 600],
  ])('lê a duração "%s" como %i minutos', (texto, minutos) => {
    expect(service.parseDuration(texto)).toBe(minutos);
  });

  it.each(['', 'abc', '0', '1.5h', '1,5h', '11h', '601', '30 reais'])(
    'recusa a duração "%s"',
    (texto) => {
      expect(service.parseDuration(texto)).toBeNull();
    },
  );
});
