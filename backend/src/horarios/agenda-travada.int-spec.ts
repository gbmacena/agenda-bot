import { Conflito } from '../common/conflito';
import { instante } from '../common/datas';
import { PrismaService } from '../prisma/prisma.service';
import { cancelarHorario, marcarHorario } from '../schedule/marcar-horario';
import { criarConta, gravarHorario } from '../../test/apoio/conta';
import { comAgendaTravada } from './agenda-travada';

describe('agenda travada, com PostgreSQL', () => {
  const prisma = new PrismaService();

  afterAll(() => prisma.$disconnect());

  const pedido = {
    dia: '2030-01-10',
    startTime: '10:00',
    endTime: '11:00',
    clientName: 'Ana',
    service: 'Retorno',
  };

  it('de 50 pedidos juntos para a mesma vaga, só um entra', async () => {
    const { id: userId } = await criarConta(prisma);

    const respostas = await Promise.all(
      Array.from({ length: 50 }, () =>
        marcarHorario(prisma, { userId, ...pedido }),
      ),
    );

    expect(respostas.filter(Boolean)).toHaveLength(1);
    expect(await prisma.horario.count({ where: { userId } })).toBe(1);
    // Quem perdeu não deixa cadastro pela metade
    expect(await prisma.cliente.count({ where: { userId } })).toBe(1);
  });

  it('sem a trava e sem a conferência, a restrição do banco segura sozinha', async () => {
    const { id: userId } = await criarConta(prisma);
    const base = await gravarHorario(prisma, userId, '2030-01-10', '10:00');

    const respostas = await Promise.allSettled(
      Array.from({ length: 20 }, () =>
        gravarHorario(prisma, userId, '2030-01-11', '10:00', {
          clienteId: base.clienteId,
          servicoId: base.servicoId,
        }),
      ),
    );

    expect(respostas.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await prisma.horario.count({ where: { userId } })).toBe(2);
  });

  it('transforma o erro da restrição no 409 de ocupado', async () => {
    const { id: userId } = await criarConta(prisma);
    await gravarHorario(prisma, userId, '2030-01-10', '10:00');

    const cruzar = comAgendaTravada(prisma, userId, (tx) =>
      gravarHorario(tx as PrismaService, userId, '2030-01-10', '10:30'),
    );

    await expect(cruzar).rejects.toThrow(Conflito);
    await expect(cruzar).rejects.toMatchObject({ motivo: 'OCUPADO' });
  });

  it('encostar não é cruzar, e quem cancelou ou faltou não ocupa', async () => {
    const { id: userId } = await criarConta(prisma);
    await gravarHorario(prisma, userId, '2030-01-10', '09:00');
    await gravarHorario(prisma, userId, '2030-01-10', '10:00', {
      status: 'CANCELADO',
    });
    await gravarHorario(prisma, userId, '2030-01-10', '10:00', {
      status: 'FALTOU',
    });

    await gravarHorario(prisma, userId, '2030-01-10', '10:00');

    expect(await prisma.horario.count({ where: { userId } })).toBe(4);
  });

  it('a mesma hora em outra conta não atrapalha', async () => {
    const [a, b] = [await criarConta(prisma), await criarConta(prisma)];

    expect(
      await marcarHorario(prisma, { userId: a.id, ...pedido }),
    ).toBeTruthy();
    expect(
      await marcarHorario(prisma, { userId: b.id, ...pedido }),
    ).toBeTruthy();
  });

  it('guarda no histórico quem marcou e quem desmarcou', async () => {
    const { id: userId } = await criarConta(prisma);
    const horario = await marcarHorario(prisma, { userId, ...pedido });

    await cancelarHorario(prisma, userId, horario!.id);

    const historico = await prisma.historico.findMany({
      where: { horarioId: horario!.id },
      orderBy: { em: 'asc' },
    });
    expect(historico.map((h) => [h.acao, h.autor])).toEqual([
      ['CRIADO', 'PROFISSIONAL'],
      ['CANCELADO', 'PROFISSIONAL'],
    ]);
    expect(historico[0].para).toMatchObject({
      dia: '2030-01-10',
      hora: '10:00',
    });
    expect(horario!.inicio).toEqual(instante('2030-01-10', 600));
  });

  it('apagar a conta apaga tudo dela', async () => {
    const { id } = await criarConta(prisma);
    await gravarHorario(prisma, id, '2030-01-10', '10:00');

    await prisma.user.delete({ where: { id } });

    expect(await prisma.cliente.count({ where: { userId: id } })).toBe(0);
  });
});
