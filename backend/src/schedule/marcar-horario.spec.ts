import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { marcarHorario } from './marcar-horario';

describe('marcarHorario', () => {
  const horario = {
    userId: '1',
    date: new Date('2030-01-01'),
    startTime: '10:00',
    endTime: '11:00',
    clientName: 'Ana',
  };
  const disputa = new Prisma.PrismaClientKnownRequestError('disputa', {
    code: 'P2034',
    clientVersion: '6',
  });
  const comTransacao = ($transaction: jest.Mock) =>
    ({ $transaction }) as unknown as PrismaService;

  it('confere de novo quando outro pedido gravou no meio', async () => {
    const transacao = jest
      .fn()
      .mockRejectedValueOnce(disputa)
      .mockResolvedValue(null);

    await expect(
      marcarHorario(comTransacao(transacao), horario),
    ).resolves.toBeNull();
    expect(transacao).toHaveBeenCalledTimes(2);
  });

  it('desiste depois de cinco disputas e não repete outros erros', async () => {
    const sempre = jest.fn().mockRejectedValue(disputa);
    await expect(marcarHorario(comTransacao(sempre), horario)).rejects.toBe(
      disputa,
    );
    expect(sempre).toHaveBeenCalledTimes(5);

    const fora = jest.fn().mockRejectedValue(new Error('banco fora'));
    await expect(marcarHorario(comTransacao(fora), horario)).rejects.toThrow(
      'banco fora',
    );
    expect(fora).toHaveBeenCalledTimes(1);
  });
});
