import { PrismaService } from '../prisma/prisma.service';
import { meiaNoiteUTC } from '../common/datas';
import { criarConta } from '../../test/apoio/conta';
import { marcarHorario } from './marcar-horario';

describe('marcarHorario com PostgreSQL', () => {
  const prisma = new PrismaService();

  afterAll(() => prisma.$disconnect());

  it('de 20 pedidos juntos para a mesma vaga, só um entra', async () => {
    const { id: userId } = await criarConta(prisma);
    const pedido = {
      userId,
      date: meiaNoiteUTC('2030-01-10'),
      startTime: '10:00',
      endTime: '11:00',
      clientName: 'Ana',
    };

    const respostas = await Promise.all(
      Array.from({ length: 20 }, () => marcarHorario(prisma, pedido)),
    );

    expect(respostas.filter(Boolean)).toHaveLength(1);
    await expect(prisma.schedule.count({ where: { userId } })).resolves.toBe(1);
  });
});
