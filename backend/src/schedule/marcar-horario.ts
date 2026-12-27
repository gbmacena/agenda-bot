import { Prisma, Schedule } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const TENTATIVAS = 5;

type Horario = Pick<
  Schedule,
  'userId' | 'date' | 'startTime' | 'endTime' | 'clientName'
> &
  Partial<Pick<Schedule, 'service' | 'duration'>>;

/**
 * Confere e grava na mesma transação, para dois pedidos juntos não marcarem o
 * mesmo horário. Devolve null se o horário já está ocupado.
 */
export async function marcarHorario(
  prisma: PrismaService,
  horario: Horario,
): Promise<Schedule | null> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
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
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      // P2034: outro pedido gravou no meio do caminho. Confere de novo.
      const disputa =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034';
      if (!disputa || tentativa === TENTATIVAS) throw error;
    }
  }
}
