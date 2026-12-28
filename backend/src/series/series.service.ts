import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Cliente, Horario, Origem, Serie, Servico } from '@prisma/client';
import { Conflito } from '../common/conflito';
import {
  DIA_MIN,
  emHora,
  emMinutos,
  meiaNoiteUTC,
  noBrasil,
  somarDias,
  type Dia,
} from '../common/datas';
import { dentroDoExpediente, faixasDoDia } from '../expediente/expediente';
import { comAgendaTravada, type Transacao } from '../horarios/agenda-travada';
import { registrar } from '../horarios/historico';
import { conferirLugar, periodo } from '../horarios/regras';
import { carregarAgenda } from '../motor/carregar-agenda';
import { opcoesDoDia } from '../motor/opcoes';
import { PrismaService } from '../prisma/prisma.service';
import {
  datasDaSerie,
  periodoNoDia,
  proximaData,
  segundaDe,
  type Regra,
} from './datas-da-serie';
import { conferirDatas, gerar, HORIZONTE, lerDia, regraDe } from './gerar';
import type {
  EncerrarSerieDto,
  MudarSerieDto,
  NovaSerieDto,
  SimularSerieDto,
} from './series.dto';
import {
  comTudo,
  mostrarSerie,
  type SerieMudadaSaida,
  type SerieSaida,
  type SimulacaoDaSerieSaida,
} from './series.saida';

@Injectable()
export class SeriesService {
  constructor(private prisma: PrismaService) {}

  /** As que ainda têm data pela frente. */
  async listar(userId: string, clienteId?: string): Promise<SerieSaida[]> {
    const agora = new Date();
    const hoje = meiaNoiteUTC(noBrasil(agora).dia);
    const series = await this.prisma.serie.findMany({
      where: { userId, clienteId, OR: [{ ate: null }, { ate: { gte: hoje } }] },
      include: comTudo(agora),
      orderBy: [{ criadaEm: 'asc' }, { id: 'asc' }],
    });
    return series
      .filter((s) => proximaData(regraDe(s), noBrasil(agora).dia, agora))
      .map(mostrarSerie);
  }

  /** Só lê. Quem confere de verdade é a gravação. */
  async simular(
    userId: string,
    dto: SimularSerieDto,
  ): Promise<SimulacaoDaSerieSaida> {
    const agora = new Date();
    const { cliente, regra } = await ler(this.prisma, userId, dto, agora);
    const datas = await conferirDatas(
      this.prisma,
      userId,
      regra,
      diasAte(regra, agora),
      agora,
    );
    const agenda = await carregarAgenda(this.prisma, userId, {
      de: regra.primeiroDia,
      ate: somarDias(noBrasil(agora).dia, HORIZONTE),
      agora,
    });
    return {
      datas: datas.map(({ dia, problema }) => {
        const [perto] =
          problema === null || problema === 'FERIADO'
            ? []
            : opcoesDoDia(
                {
                  id: cliente.id,
                  clienteId: cliente.id,
                  nome: cliente.nome,
                  tipo: 'DESEJADO',
                  dia,
                  min: regra.inicioMin,
                  duracao: regra.duracaoMin,
                },
                dia,
                agenda.livres.get(dia) ?? [],
                agenda.menorServico,
              );
        return {
          dia,
          situacao: problema ?? 'OK',
          alternativa: perto ? emHora(perto.de) : null,
        };
      }),
      foraDoExpediente: await foraDoExpediente(this.prisma, userId, regra),
    };
  }

  criar(userId: string, dto: NovaSerieDto): Promise<SerieSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const { cliente, servico, regra } = await ler(tx, userId, dto, agora);
      const gravada = {
        userId,
        clienteId: cliente.id,
        servicoId: servico.id,
        primeiroDia: meiaNoiteUTC(regra.primeiroDia),
        inicioMin: regra.inicioMin,
        duracaoMin: regra.duracaoMin,
        intervaloSemanas: regra.intervaloSemanas,
        ate: regra.ate && meiaNoiteUTC(regra.ate),
      };
      // A resposta se perdeu e o pedido veio de novo: é a mesma repetição
      const igual = await tx.serie.findFirst({
        where: gravada,
        include: comTudo(agora),
      });
      if (igual) return mostrarSerie(igual);

      if (!dto.mesmoAssim && (await foraDoExpediente(tx, userId, regra))) {
        throw new Conflito(
          'FORA_DO_EXPEDIENTE',
          'Esse horário fica fora do seu expediente.',
        );
      }
      const serie = await tx.serie.create({
        data: {
          ...gravada,
          precoCentavos: servico.precoCentavos,
          geradaAte: meiaNoiteUTC(somarDias(noBrasil(agora).dia, HORIZONTE)),
        },
      });

      const dias = diasAte(regra, agora);
      const escolhas = new Map(dto.escolhas?.map((e) => [e.dia, e.hora]));
      if ([...escolhas.keys()].some((dia) => !dias.includes(dia))) {
        throw new BadRequestException('Uma das datas não é desta repetição.');
      }
      await gerar(
        tx,
        serie,
        dias.filter((dia) => !escolhas.has(dia)),
        agora,
        'PROFISSIONAL',
      );
      for (const [dia, hora] of escolhas) {
        const lugar = {
          dia,
          min: emMinutos(hora),
          duracao: regra.duracaoMin,
        };
        await conferirLugar(tx, userId, lugar, agora, { cliente });
        const h = await tx.horario.create({
          data: {
            userId,
            clienteId: cliente.id,
            servicoId: servico.id,
            precoCentavos: servico.precoCentavos,
            ...periodo(lugar),
            serieId: serie.id,
            serieDia: meiaNoiteUTC(dia),
            mexido: true,
          },
        });
        await registrar(tx, h.id, 'PROFISSIONAL', 'CRIADO', undefined, h);
      }

      const pronta = mostrarSerie(await reler(tx, serie.id, agora));
      if (!pronta.proximo) {
        throw new Conflito(
          'SEM_DATAS',
          'Nenhuma dessas datas está livre. Escolha outro dia ou outra hora.',
        );
      }
      return pronta;
    });
  }

  /**
   * "Todas as próximas". A repetição antiga termina na véspera e uma nova
   * continua dela. O que alguém já mexeu à mão fica, e a semana dele não ganha
   * outro horário.
   */
  mudar(
    userId: string,
    id: string,
    dto: MudarSerieDto,
  ): Promise<SerieMudadaSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const antiga = await achar(tx, userId, id);
      const { primeira, ficam } = await cortar(
        tx,
        antiga,
        dto.aPartirDe,
        agora,
      );

      const servico =
        dto.servicoId !== undefined && dto.servicoId !== antiga.servicoId
          ? await tx.servico.findFirst({ where: { id: dto.servicoId, userId } })
          : undefined;
      if (servico === null) {
        throw new NotFoundException('Serviço não encontrado');
      }
      const antes = regraDe(antiga);
      const regra: Regra = {
        primeiroDia: dto.dia ?? primeira,
        inicioMin:
          dto.hora === undefined ? antes.inicioMin : emMinutos(dto.hora),
        duracaoMin: dto.duracaoMin ?? servico?.duracaoMin ?? antes.duracaoMin,
        intervaloSemanas: dto.intervaloSemanas ?? antes.intervaloSemanas,
        ate: antes.ate,
      };
      conferirRegra(regra, agora);

      const nova = await tx.serie.create({
        data: {
          userId,
          clienteId: antiga.clienteId,
          servicoId: servico?.id ?? antiga.servicoId,
          precoCentavos: servico ? servico.precoCentavos : antiga.precoCentavos,
          primeiroDia: meiaNoiteUTC(regra.primeiroDia),
          inicioMin: regra.inicioMin,
          duracaoMin: regra.duracaoMin,
          intervaloSemanas: regra.intervaloSemanas,
          ate: antiga.ate,
          geradaAte: meiaNoiteUTC(somarDias(noBrasil(agora).dia, HORIZONTE)),
          origemId: antiga.id,
        },
      });
      const semanas = new Set(ficam.map((h) => segundaDe(lerDia(h.serieDia!))));
      const dias = diasAte(regra, agora).filter(
        (dia) => !semanas.has(segundaDe(dia)),
      );
      // A primeira é a que a pessoa está vendo: se não couber, nada muda
      if (dias[0] === regra.primeiroDia) {
        const cliente = await tx.cliente.findUniqueOrThrow({
          where: { id: antiga.clienteId },
        });
        await conferirLugar(
          tx,
          userId,
          {
            dia: regra.primeiroDia,
            min: regra.inicioMin,
            duracao: regra.duracaoMin,
          },
          agora,
          { mesmoAssim: dto.mesmoAssim, cliente },
        );
      }
      await gerar(tx, nova, dias, agora, 'PROFISSIONAL', regra.primeiroDia);
      return {
        ...mostrarSerie(await reler(tx, nova.id, agora)),
        mantidos: diasMantidos(ficam),
      };
    });
  }

  /** Só a primeira data conta como desmarcada. As outras deixam de existir. */
  encerrar(
    userId: string,
    id: string,
    { aPartirDe, quem }: EncerrarSerieDto,
  ): Promise<SerieMudadaSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const serie = await achar(tx, userId, id);
      const { ficam } = await cortar(tx, serie, aPartirDe, agora, {
        desmarcar: quem,
      });
      return {
        ...mostrarSerie(await reler(tx, id, agora)),
        mantidos: diasMantidos(ficam),
      };
    });
  }

  /** Completa as datas e diz o que ainda pede uma decisão. */
  async completar(userId: string): Promise<SerieSaida[]> {
    // Quem completa é a própria entrada da agenda travada
    await comAgendaTravada(this.prisma, userId, () => Promise.resolve());
    return (await this.listar(userId)).filter((s) =>
      s.pulos.some((p) => p.motivo !== 'FERIADO'),
    );
  }

  async resolverPulo(userId: string, id: string): Promise<SerieSaida> {
    const agora = new Date();
    const pulo = await this.prisma.seriePulo.findFirst({
      where: { id, serie: { userId } },
    });
    if (!pulo) throw new NotFoundException('Data não encontrada');
    await this.prisma.seriePulo.update({
      where: { id },
      data: { resolvidoEm: pulo.resolvidoEm ?? agora },
    });
    return mostrarSerie(await reler(this.prisma, pulo.serieId, agora));
  }
}

async function achar(tx: Transacao, userId: string, id: string) {
  const serie = await tx.serie.findFirst({ where: { id, userId } });
  if (!serie) throw new NotFoundException('Repetição não encontrada');
  return serie;
}

/**
 * Termina a repetição antes da primeira data pedida. Apaga as datas geradas em
 * que ninguém tocou e devolve as que ficam: mexidas à mão ou à espera de novo
 * horário. O passado nunca muda.
 */
async function cortar(
  tx: Transacao,
  serie: Serie,
  aPartirDe: Dia,
  agora: Date,
  { desmarcar }: { desmarcar?: Origem } = {},
) {
  const regra = regraDe(serie);
  const hoje = noBrasil(agora).dia;
  const de = aPartirDe > hoje ? aPartirDe : hoje;
  const primeira = proximaData(regra, de, agora);
  if (!primeira) {
    throw new Conflito('ENCERRADA', 'Essa repetição já terminou.');
  }

  const linhas = await tx.horario.findMany({
    where: {
      serieId: serie.id,
      serieDia: { gte: meiaNoiteUTC(primeira) },
      status: { in: ['AGENDADO', 'SUSPENSO', 'CANCELADO'] },
    },
    orderBy: { inicio: 'asc' },
  });
  const ehPrimeira = (h: Horario) => lerDia(h.serieDia!) === primeira;
  const sai = (h: Horario) =>
    h.status === 'AGENDADO' &&
    h.inicio > agora &&
    // A primeira é a que está sendo mudada, mesmo que já tenha sido mexida
    (!h.mexido || ehPrimeira(h));

  const saem = linhas.filter(sai);
  if (desmarcar) {
    for (const h of saem.filter(ehPrimeira)) {
      await registrar(tx, h.id, desmarcar, 'CANCELADO', h);
      await tx.horario.update({
        where: { id: h.id },
        data: {
          status: 'CANCELADO',
          canceladoEm: agora,
          canceladoPor: desmarcar,
          conflitoAntigo: false,
          mexido: true,
        },
      });
    }
  }
  await tx.horario.deleteMany({
    where: {
      id: {
        in: saem.filter((h) => !desmarcar || !ehPrimeira(h)).map((h) => h.id),
      },
    },
  });
  await tx.seriePulo.deleteMany({
    where: { serieId: serie.id, dia: { gte: meiaNoiteUTC(primeira) } },
  });
  await tx.serie.update({
    where: { id: serie.id },
    data: { ate: meiaNoiteUTC(somarDias(primeira, -1)) },
  });
  return {
    primeira,
    ficam: linhas.filter((h) => !sai(h)),
  };
}

const diasMantidos = (ficam: Horario[]) =>
  ficam
    .filter((h) => h.status !== 'CANCELADO')
    .map((h) => noBrasil(h.inicio).dia);

const reler = (tx: Transacao, id: string, agora: Date) =>
  tx.serie.findUniqueOrThrow({ where: { id }, include: comTudo(agora) });

const diasAte = (regra: Regra, agora: Date): Dia[] =>
  datasDaSerie(
    regra,
    regra.primeiroDia,
    somarDias(noBrasil(agora).dia, HORIZONTE),
  );

async function ler(
  tx: Transacao,
  userId: string,
  dto: SimularSerieDto,
  agora: Date,
): Promise<{ cliente: Cliente; servico: Servico; regra: Regra }> {
  const cliente = await tx.cliente.findFirst({
    where: { id: dto.clienteId, userId },
  });
  if (!cliente) throw new NotFoundException('Cliente não encontrado');
  const servico = await tx.servico.findFirst({
    where: { id: dto.servicoId, userId },
  });
  if (!servico) throw new NotFoundException('Serviço não encontrado');
  if (cliente.arquivadoEm || servico.arquivadoEm) {
    throw new Conflito(
      'ARQUIVADO',
      `${cliente.arquivadoEm ? cliente.nome : servico.nome} está em arquivados.`,
    );
  }
  const regra: Regra = {
    primeiroDia: dto.primeiroDia,
    inicioMin: emMinutos(dto.hora),
    duracaoMin: dto.duracaoMin ?? servico.duracaoMin,
    intervaloSemanas: dto.intervaloSemanas,
    ate: dto.ate ?? null,
  };
  conferirRegra(regra, agora);
  return { cliente, servico, regra };
}

export function conferirRegra(regra: Regra, agora: Date) {
  if (regra.inicioMin + regra.duracaoMin > DIA_MIN) {
    throw new BadRequestException('O horário precisa terminar no mesmo dia.');
  }
  if (regra.primeiroDia > somarDias(noBrasil(agora).dia, HORIZONTE)) {
    throw new BadRequestException(
      `A primeira data precisa ser nos próximos ${HORIZONTE} dias.`,
    );
  }
  if (regra.ate !== null && regra.ate < regra.primeiroDia) {
    throw new BadRequestException(
      'O último dia precisa vir depois do primeiro.',
    );
  }
  if (periodoNoDia(regra, regra.primeiroDia).inicio <= agora) {
    throw new Conflito('PASSADO', 'Esse horário já passou.');
  }
}

async function foraDoExpediente(tx: Transacao, userId: string, regra: Regra) {
  const linhas = await tx.expediente.findMany({ where: { userId } });
  return !dentroDoExpediente(
    faixasDoDia(linhas, regra.primeiroDia),
    regra.inicioMin,
    regra.inicioMin + regra.duracaoMin,
  );
}
