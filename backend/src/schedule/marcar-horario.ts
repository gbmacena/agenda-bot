import type { Schedule } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Horario = Pick<
  Schedule,
  'userId' | 'date' | 'startTime' | 'endTime' | 'clientName'
> &
  Partial<Pick<Schedule, 'service' | 'duration'>>;

/**
 * Confere e grava na mesma transação, com a linha do dono travada. Dois pedidos
 * juntos para a mesma agenda entram um de cada vez, e o segundo vê o primeiro.
 * Devolve null se o horário já está ocupado.
 */
export function marcarHorario(
  prisma: PrismaService,
  horario: Horario,
): Promise<Schedule | null> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${horario.userId} FOR UPDATE`;

    const ocupado = await tx.schedule.findFirst({
      where: {
        userId: horario.userId,
        date: horario.date,
        status: 'AGENDADO',
        startTime: { lt: horario.endTime },
        endTime: { gt: horario.startTime },
      },
    });
    return ocupado ? null : tx.schedule.create({ data: horario });
  });
}
