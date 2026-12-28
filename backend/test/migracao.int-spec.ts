import { PrismaClient } from '@prisma/client';
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const NOVA = '20261227200000_agenda_com_clientes';
const RETIRA = '20261228120000_retira_o_bot';

/** Banco próprio, parado na versão antiga, com os defeitos que ela deixava gravar. */
describe('migração dos horários antigos', () => {
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname += '_migracao';
  const banco = new PrismaClient({ datasourceUrl: url.toString() });
  const pasta = mkdtempSync(join(tmpdir(), 'migracao-'));

  const prisma = (comando: string) =>
    execSync(`npx prisma migrate ${comando}`, {
      stdio: 'pipe',
      env: { ...process.env, DATABASE_URL: url.toString() },
    });

  /** Para na versão anterior a esta migração. */
  const migrarAntesDe = (parada: string) => {
    cpSync('prisma', pasta, { recursive: true });
    for (const nome of readdirSync(join(pasta, 'migrations'))) {
      if (nome >= parada && nome !== 'migration_lock.toml') {
        rmSync(join(pasta, 'migrations', nome), { recursive: true });
      }
    }
    prisma(`deploy --schema ${join(pasta, 'schema.prisma')}`);
  };
  /** O que a retirada das colunas disse quando faltava um original. */
  let recusa = '';
  let colunasNaRecusa = 0;

  beforeAll(async () => {
    const dono = new PrismaClient();
    await dono.$executeRawUnsafe(
      `DROP DATABASE IF EXISTS "${url.pathname.slice(1)}"`,
    );
    await dono.$disconnect();

    migrarAntesDe(NOVA);

    await banco.$executeRaw`
      INSERT INTO "User" ("id", "name", "email", "password") VALUES
        ('marina', 'Marina', 'marina@exemplo.com', 'x'),
        ('vazia', 'Conta vazia', 'vazia@exemplo.com', 'x')`;
    await banco.$executeRaw`
      INSERT INTO "Schedule"
        ("id", "userId", "date", "startTime", "endTime", "clientName", "service", "duration", "status")
      VALUES
        ('a-painel',    'marina', '2027-01-14 00:00', '14:00', '14:45', 'Ana',         'Retorno',  NULL, 'AGENDADO'),
        ('b-bot',       'marina', '2027-01-14 03:00', '15:00', '16:00', 'ana ',        'retorno',  45,   'AGENDADO'),
        ('c-outra',     'marina', '2027-01-15 00:00', '09:00', '10:00', 'Ana Souza',   'Retorno',  45,   'AGENDADO'),
        ('d-cruza',     'marina', '2027-01-14 00:00', '14:30', '15:10', 'João',        'Visita',   NULL, 'AGENDADO'),
        ('e-cruza',     'marina', '2027-01-14 00:00', '15:05', '15:20', 'Joao',        'Visita',   NULL, 'AGENDADO'),
        ('f-cancelado', 'marina', '2027-01-14 00:00', '14:00', '15:00', 'Ana  ',       NULL,       NULL, 'CANCELADO'),
        ('g-sem-fim',   'marina', '2027-01-16 00:00', '9:00',  '',      'Ana',         '  ',       NULL, 'AGENDADO'),
        ('h-ilegivel',  'marina', '2027-01-17 00:00', 'cedo',  'tarde', 'Ana   Souza', 'Visita',   0,    'AGENDADO'),
        ('i-invertido', 'marina', '2027-01-18 00:00', '10:00', '09:00', '',            'Retorno',  NULL, 'ESTRANHO')`;

    migrarAntesDe(RETIRA);
    await banco.$executeRaw`UPDATE "Historico" SET "acao" = 'PERDIDO' WHERE "horarioId" = 'a-painel'`;
    try {
      prisma('deploy');
    } catch (e) {
      recusa = String((e as { stderr: Buffer }).stderr);
    }
    [{ n: colunasNaRecusa }] = await banco.$queryRaw<{ n: number }[]>`
      SELECT count("clientName")::int AS n FROM "Schedule"`;
    await banco.$executeRaw`UPDATE "Historico" SET "acao" = 'IMPORTADO' WHERE "acao" = 'PERDIDO'`;
    prisma(`resolve --rolled-back ${RETIRA}`);
    prisma('deploy');
  });

  afterAll(async () => {
    await banco.$disconnect();
    rmSync(pasta, { recursive: true });
  });

  it('não perde horário e guarda o original de cada um', async () => {
    const historico = await banco.historico.findMany({
      orderBy: { horarioId: 'asc' },
    });

    expect(await banco.horario.count()).toBe(9);
    expect(historico).toHaveLength(9);
    expect(historico.every((h) => h.acao === 'IMPORTADO')).toBe(true);
    expect(historico[7].de).toMatchObject({
      clientName: 'Ana   Souza',
      startTime: 'cedo',
      endTime: 'tarde',
      duration: 0,
    });
  });

  it('só apaga as colunas antigas com o original de todos guardado', async () => {
    expect(recusa).toContain('horários antigos sem o original');
    expect(colunasNaRecusa).toBe(9);
    const restam = await banco.$queryRaw`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'Schedule' AND column_name IN ('clientName', 'startTime')`;
    expect(restam).toEqual([]);
  });

  it('acerta o dia, a hora e a duração', async () => {
    const horarios = await banco.horario.findMany({ orderBy: { id: 'asc' } });

    expect(
      horarios.map(({ id, inicio, fim }) => [
        id,
        inicio.toISOString().slice(0, 16),
        (fim.getTime() - inicio.getTime()) / 60_000,
      ]),
    ).toEqual([
      ['a-painel', '2027-01-14T17:00', 45],
      // Gravado pelo bot às 03:00 UTC: continua no mesmo dia
      ['b-bot', '2027-01-14T18:00', 45],
      ['c-outra', '2027-01-15T12:00', 45],
      ['d-cruza', '2027-01-14T17:30', 40],
      ['e-cruza', '2027-01-14T18:05', 15],
      ['f-cancelado', '2027-01-14T17:00', 60],
      ['g-sem-fim', '2027-01-16T12:00', 30],
      ['h-ilegivel', '2027-01-17T03:00', 30],
      ['i-invertido', '2027-01-18T13:00', 30],
    ]);
  });

  it('junta só nomes iguais e escolhe a escrita mais usada', async () => {
    const clientes = await banco.cliente.findMany({
      include: { _count: { select: { horarios: true } } },
      orderBy: { nome: 'asc' },
    });

    expect(
      Object.fromEntries(clientes.map((c) => [c.nome, c._count.horarios])),
    ).toEqual({
      Ana: 4,
      'Ana Souza': 2,
      'Cliente sem nome': 1,
      João: 1,
      Joao: 1,
    });
  });

  it('cria os serviços com a duração mais comum', async () => {
    const servicos = await banco.servico.findMany({ orderBy: { nome: 'asc' } });

    expect(
      Object.fromEntries(servicos.map((s) => [s.nome, s.duracaoMin])),
    ).toEqual({ Retorno: 45, 'Serviço não informado': 30, Visita: 15 });
    expect(servicos.every((s) => s.precoCentavos === null)).toBe(true);
  });

  it('marca os cruzados antigos e a restrição já vale para os outros', async () => {
    const cruzados = await banco.horario.findMany({
      where: { conflitoAntigo: true },
      orderBy: { id: 'asc' },
    });
    const ana = await banco.horario.findUniqueOrThrow({
      where: { id: 'a-painel' },
    });

    expect(cruzados.map((h) => h.id)).toEqual(['b-bot', 'd-cruza', 'e-cruza']);
    await expect(
      banco.horario.create({ data: { ...ana, id: 'novo' } }),
    ).rejects.toThrow('Schedule_sem_cruzar');
  });

  it('mantém a regra de atendimento de todas as contas', async () => {
    const dias = await banco.expediente.findMany({
      where: { userId: 'vazia' },
      orderBy: { diaSemana: 'asc' },
    });

    expect(dias.map((d) => [d.diaSemana, d.deMin, d.ateMin])).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((d) => [d, 480, 1080]),
    );
  });
});
