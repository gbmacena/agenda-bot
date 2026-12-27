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

  it('trava a agenda do dono antes de conferir e só então grava', async () => {
    const passos: string[] = [];
    const passo = (nome: string, valor: unknown) =>
      jest.fn(() => {
        passos.push(nome);
        return Promise.resolve(valor);
      });
    const tx = {
      $queryRaw: passo('trava', []),
      schedule: {
        findFirst: passo('confere', null),
        create: passo('grava', horario),
      },
    };
    const prisma = {
      $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
    } as unknown as PrismaService;

    await expect(marcarHorario(prisma, horario)).resolves.toEqual(horario);
    expect(passos).toEqual(['trava', 'confere', 'grava']);
  });
});
