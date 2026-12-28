import { PrismaClient, type Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {
  agoraNoBrasil,
  diaDaSemana,
  emMinutos,
  instante,
  meiaNoiteUTC,
  somarDias,
  type Dia,
} from './common/datas';
import { feriado } from './common/feriados';

/** Uma conta fictícia com 8 clientes na próxima quinta: npm run demo. */
const EMAIL = 'marina@exemplo.com';
const SENHA = 'demonstracao';

const SERVICOS = {
  primeiro: {
    nome: 'Primeiro atendimento',
    duracaoMin: 60,
    precoCentavos: 18000,
  },
  retorno: { nome: 'Retorno', duracaoMin: 45, precoCentavos: 9000 },
  visita: { nome: 'Visita técnica', duracaoMin: 90, precoCentavos: 25000 },
  reuniao: { nome: 'Reunião', duracaoMin: 120, precoCentavos: 32000 },
  entrega: { nome: 'Entrega', duracaoMin: 30, precoCentavos: null },
};
type Servico = keyof typeof SERVICOS;
type Marcado = [hora: string, servico: Servico, cliente: string];

const QUINTA: Marcado[] = [
  ['08:00', 'primeiro', 'Renato Queiroz'],
  ['09:00', 'retorno', 'Débora Lins'],
  ['10:00', 'reuniao', 'Oficina Dois Irmãos'],
  ['13:00', 'retorno', 'Tainá Ribeiro'],
  ['14:00', 'primeiro', 'Paula Andrade'],
  ['15:00', 'retorno', 'Igor Fontes'],
  ['15:45', 'visita', 'Condomínio Vila Aurora'],
  ['17:15', 'retorno', 'Lívia Sampaio'],
];

/** Dias cheios, com espaços curtos no meio. Em nenhum cabe uma reunião de 2 horas. */
const OUTROS_DIAS: [hora: string, servico: Servico][][] = [
  [
    ['09:00', 'primeiro'],
    ['10:00', 'visita'],
    ['13:00', 'retorno'],
    ['14:45', 'primeiro'],
    ['15:45', 'visita'],
  ],
  [
    ['08:00', 'retorno'],
    ['08:45', 'primeiro'],
    ['10:30', 'visita'],
    ['13:45', 'primeiro'],
    ['14:45', 'retorno'],
    ['16:30', 'visita'],
  ],
  [
    ['08:00', 'primeiro'],
    ['10:00', 'retorno'],
    ['11:15', 'retorno'],
    ['13:00', 'visita'],
    ['15:30', 'primeiro'],
    ['17:00', 'primeiro'],
  ],
];

const OUTROS_CLIENTES = [
  'Helena Moura',
  'Marcos Araújo',
  'Joana Prado',
  'Sérgio Bastos',
  'Bianca Teles',
  'Caio Menezes',
  'Maria Eduarda Cavalcanti',
  'João Silva',
  'Rosa Nunes',
  'Otávio Reis',
  'Camila Freitas',
  'Padaria do Largo',
  'Luís Peixoto',
];

/** A próxima quinta com sexta normal depois, para a demonstração caber sempre. */
function proximaQuinta(hoje: Dia) {
  let dia = somarDias(hoje, 2);
  while (diaDaSemana(dia) !== 4 || feriado(dia) || feriado(somarDias(dia, 1))) {
    dia = somarDias(dia, 1);
  }
  return dia;
}

async function criar(prisma: PrismaClient) {
  await prisma.user.deleteMany({ where: { email: EMAIL } });

  const hoje = agoraNoBrasil().dia;
  const quinta = proximaQuinta(hoje);
  const comeco = somarDias(quinta, -12 * 7);
  const { id: userId } = await prisma.user.create({
    data: {
      name: 'Marina Duarte',
      email: EMAIL,
      password: await bcrypt.hash(SENHA, 10),
      createdAt: instante(comeco, 480),
      expedientes: {
        create: [1, 2, 3, 4, 5].flatMap((diaSemana) =>
          [
            [480, 720],
            [780, 1080],
          ].map(([deMin, ateMin]) => ({
            valeDesde: meiaNoiteUTC(comeco),
            diaSemana,
            deMin,
            ateMin,
          })),
        ),
      },
    },
  });

  const servicos = new Map<string, string>();
  for (const [chave, servico] of Object.entries(SERVICOS)) {
    const { id } = await prisma.servico.create({
      data: { userId, ...servico },
    });
    servicos.set(chave, id);
  }
  const clientes = new Map<string, string>();
  const nomes = [...QUINTA.map(([, , nome]) => nome), ...OUTROS_CLIENTES];
  for (const [i, nome] of nomes.entries()) {
    const { id } = await prisma.cliente.create({
      data: {
        userId,
        nome,
        // DDD 00 não existe: a mensagem nunca chega a uma pessoa de verdade
        telefone: nome === 'Igor Fontes' ? null : `55009000000${10 + i}`,
      },
    });
    clientes.set(nome, id);
  }

  const horarios: Prisma.HorarioCreateManyInput[] = [];
  const marcar = (dia: Dia, [hora, servico, cliente]: Marcado) => {
    const inicio = instante(dia, emMinutos(hora));
    const { duracaoMin, precoCentavos } = SERVICOS[servico];
    horarios.push({
      userId,
      clienteId: clientes.get(cliente)!,
      servicoId: servicos.get(servico)!,
      inicio,
      fim: new Date(inicio.getTime() + duracaoMin * 60_000),
      precoCentavos,
    });
  };

  let vez = 0;
  for (let i = 0; i <= 12 * 7 + 35; i++) {
    const dia = somarDias(comeco, i);
    const semana = diaDaSemana(dia);
    if (semana === 0 || semana === 6 || feriado(dia)) continue;
    // As pessoas da quinta já vinham na quinta, uma semana sim, outra não
    if (dia === quinta || (dia < quinta && semana === 4 && i % 2 === 0)) {
      QUINTA.forEach((marcado) => marcar(dia, marcado));
      continue;
    }
    for (const [hora, servico] of OUTROS_DIAS[i % OUTROS_DIAS.length]) {
      marcar(dia, [
        hora,
        servico,
        OUTROS_CLIENTES[vez++ % OUTROS_CLIENTES.length],
      ]);
    }
  }
  await prisma.horario.createMany({ data: horarios });
  const gravados = await prisma.horario.findMany({ where: { userId } });
  await prisma.historico.createMany({
    data: gravados.map((h) => ({
      horarioId: h.id,
      em: new Date(Math.min(h.inicio.getTime(), Date.now()) - 7 * 86_400_000),
      autor: 'PROFISSIONAL' as const,
      acao: 'CRIADO',
    })),
  });
  return quinta;
}

async function rodar() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'A demonstração apaga e recria uma conta. Não roda em produção.',
    );
  }
  const prisma = new PrismaClient();
  try {
    const quinta = await criar(prisma);
    console.log(
      `Pronto. Entre com ${EMAIL} e a senha ${SENHA}.\n` +
        `Os 8 clientes estão na quinta, ${quinta.split('-').reverse().join('/')}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void rodar().catch((erro: Error) => {
  console.error(erro.message);
  process.exitCode = 1;
});
