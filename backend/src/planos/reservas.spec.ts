import { prazo } from './reservas';

describe('prazo da reserva', () => {
  const agora = new Date('2027-01-13T10:00:00-03:00');

  it.each([
    ['24 horas', '2027-01-20T14:00:00-03:00', '2027-01-14T10:00:00-03:00'],
    [
      '1 hora antes da vaga, se vier antes',
      '2027-01-13T16:00:00-03:00',
      '2027-01-13T15:00:00-03:00',
    ],
    [
      'o começo da vaga, se já falta menos de 1 hora',
      '2027-01-13T10:45:00-03:00',
      '2027-01-13T10:45:00-03:00',
    ],
  ])('%s', (_, vaga, vence) => {
    expect(prazo(agora, new Date(vaga))).toEqual(new Date(vence));
  });
});
