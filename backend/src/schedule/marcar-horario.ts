import type { Horario } from '@prisma/client';
import { emMinutos, instante } from '../common/datas';
import {
  comAgendaTravada,
  quemOcupa,
  type Transacao,
} from '../horarios/agenda-travada';
import { registrar } from '../horarios/historico';
import { PrismaService } from '../prisma/prisma.service';

interface Pedido {
  userId: string;
  dia: string;
  startTime: string;
  endTime: string;
  clientName: string;
  service: string;
}

/** Marca pelo nome do cliente e do serviço. Devolve null se já está ocupado. */
export function marcarHorario(
  prisma: PrismaService,
  { dia, ...pedido }: Pedido,
): Promise<Horario | null> {
  return comAgendaTravada(prisma, pedido.userId, async (tx) => {
    const inicio = instante(dia, emMinutos(pedido.startTime));
    const fim = instante(dia, emMinutos(pedido.endTime));
    if (await quemOcupa(tx, pedido.userId, inicio, fim)) return null;

    const duration = emMinutos(pedido.endTime) - emMinutos(pedido.startTime);
    const { clienteId, servicoId } = await peloNome(tx, pedido, duration);
    const horario = await tx.horario.create({
      data: {
        ...pedido,
        clienteId,
        servicoId,
        inicio,
        fim,
        date: new Date(dia),
        duration,
      },
    });
    await registrar(
      tx,
      horario.id,
      'PROFISSIONAL',
      'CRIADO',
      undefined,
      horario,
    );
    return horario;
  });
}

/** O bot só conhece nomes: usa o cadastro que tiver o mesmo, ou cria um. */
async function peloNome(
  tx: Transacao,
  {
    userId,
    clientName,
    service,
  }: Pick<Pedido, 'userId' | 'clientName' | 'service'>,
  duracaoMin: number,
) {
  const [cliente] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Cliente"
    WHERE "userId" = ${userId} AND lower("nome") = lower(${clientName}) AND "arquivadoEm" IS NULL
    ORDER BY "criadoEm", "id" LIMIT 1`;
  const [servico] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Servico"
    WHERE "userId" = ${userId} AND lower("nome") = lower(${service}) AND "arquivadoEm" IS NULL
    ORDER BY "id" LIMIT 1`;
  const { id: clienteId } =
    cliente ??
    (await tx.cliente.create({ data: { userId, nome: clientName } }));
  const { id: servicoId } =
    servico ??
    (await tx.servico.create({ data: { userId, nome: service, duracaoMin } }));
  return { clienteId, servicoId };
}

/** Devolve null se não há horário marcado com este id, ou se ele já passou. */
export function cancelarHorario(
  prisma: PrismaService,
  userId: string,
  id: string,
): Promise<Horario | null> {
  return comAgendaTravada(prisma, userId, async (tx, agora) => {
    const horario = await tx.horario.findFirst({
      where: { id, userId, status: 'AGENDADO', inicio: { gt: agora } },
    });
    if (!horario) return null;
    await registrar(tx, id, 'PROFISSIONAL', 'CANCELADO', horario);
    return tx.horario.update({
      where: { id },
      data: {
        status: 'CANCELADO',
        canceladoEm: agora,
        canceladoPor: 'PROFISSIONAL',
        conflitoAntigo: false,
      },
    });
  });
}
