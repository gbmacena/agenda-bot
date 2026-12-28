import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { Conflito } from '../common/conflito';
import { emMinutos, instante, somarDias } from '../common/datas';
import { hashDe, tokenDe } from '../convites/token';
import { comAgendaTravada, type Transacao } from '../horarios/agenda-travada';
import { registrar } from '../horarios/historico';
import type { PeriodoDto } from '../horarios/horarios.dto';
import { conferirLugar, periodo } from '../horarios/regras';
import { PrismaService } from '../prisma/prisma.service';
import { mostrarOpcao } from '../sugestoes/sugestoes.saida';
import { lerPeriodo, marcadosNoPeriodo, montar } from './montar';
import {
  comHorario,
  vagasPara,
  type PropostaCompleta,
} from './opcoes-da-proposta';
import type {
  BloquearDto,
  LugarDto,
  NovoPlanoDto,
  SimularDto,
} from './planos.dto';
import {
  comPropostas,
  mostrarPeriodo,
  mostrarPlano,
  statusDe,
  type BloqueioSaida,
  type PlanoSaida,
  type SimulacaoSaida,
} from './planos.saida';
import { EM_ABERTO, prazo, reservasNoPeriodo, soltar } from './reservas';

@Injectable()
export class PlanosService {
  constructor(private prisma: PrismaService) {}

  /** Só lê. Quem confere de verdade é a gravação. */
  async simular(userId: string, dto: SimularDto): Promise<SimulacaoSaida> {
    const agora = new Date();
    const { simulacao } = await montar(
      this.prisma,
      userId,
      lerPeriodo(dto, agora),
      agora,
      dto.fixados,
    );
    return simulacao;
  }

  /** Tudo ou nada: bloqueio, suspensos, reservas e propostas entram juntos. */
  criar(userId: string, dto: NovoPlanoDto): Promise<PlanoSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const fechado = lerPeriodo(dto, agora);
      const { simulacao, afetados, perdidas } = await montar(
        tx,
        userId,
        fechado,
        agora,
        dto.itens,
      );
      // Se alguém entrou, saiu ou tomou uma vaga desde a simulação, para tudo
      const pedidos = new Map(dto.itens.map((i) => [i.horarioId, i.para]));
      const igual =
        pedidos.size === simulacao.itens.length &&
        simulacao.itens.every(({ horario, para }) => {
          const pedido = pedidos.get(horario.id);
          return (
            pedido !== undefined &&
            pedido?.dia === para?.dia &&
            pedido?.hora === para?.hora
          );
        });
      if (!igual) {
        throw new Conflito(
          'PLANO_MUDOU',
          'A agenda mudou enquanto você conferia. Veja como ficou e confirme de novo.',
          { simulacao },
        );
      }

      await soltar(tx, perdidas, 'SEM_VAGA');
      const bloqueio = await fecharPeriodo(tx, userId, fechado, dto.motivo);
      // Fechado de novo, o bloqueio passa a apontar para o plano mais novo
      await tx.plano.updateMany({
        where: { bloqueioId: bloqueio.id },
        data: { bloqueioId: null },
      });
      const plano = await tx.plano.create({
        data: { userId, ...fechado, bloqueioId: bloqueio.id },
      });
      for (const [i, horario] of afetados.entries()) {
        const { para, semVaga } = simulacao.itens[i];
        await tx.horario.update({
          where: { id: horario.id },
          data: { status: 'SUSPENSO' },
        });
        await registrar(tx, horario.id, 'PROFISSIONAL', 'SUSPENSO', horario);
        const proposta = await tx.proposta.create({
          data: {
            planoId: plano.id,
            horarioId: horario.id,
            status: 'SEM_VAGA',
            originalInicio: horario.inicio,
            motivos: (para?.motivos ?? [
              semVaga,
            ]) as unknown as Prisma.InputJsonValue,
          },
        });
        if (para) await reservar(tx, proposta, horario, para, agora);
      }
      return mostrarPlano(await achar(tx, userId, plano.id), agora);
    });
  }

  async listar(userId: string, abertos = false) {
    const agora = new Date();
    const planos = await this.prisma.plano.findMany({
      where: {
        userId,
        ...(abertos && {
          propostas: { some: { status: { in: [...EM_ABERTO] } } },
        }),
      },
      include: comPropostas,
      orderBy: { inicio: 'desc' },
      take: 20,
    });
    return planos.map((p) => mostrarPlano(p, agora));
  }

  async abrir(userId: string, id: string) {
    return mostrarPlano(await achar(this.prisma, userId, id), new Date());
  }

  /** O profissional abriu a conversa. Se enviou, não dá para saber. */
  async abriuMensagem(userId: string, id: string): Promise<PlanoSaida> {
    const agora = new Date();
    const proposta = await acharProposta(this.prisma, userId, id);
    if (statusDe(proposta, agora) !== 'AGUARDANDO') {
      throw new Conflito('SEM_LINK', 'Não há vaga reservada para enviar.');
    }
    await this.prisma.proposta.update({
      where: { id },
      data: { abertaEm: proposta.abertaEm ?? agora },
    });
    return this.abrir(userId, proposta.planoId);
  }

  async opcoes(userId: string, id: string) {
    const agora = new Date();
    const proposta = await acharProposta(this.prisma, userId, id);
    const vagas = await vagasPara(this.prisma, proposta, agora);
    return (await vagas.melhores()).map(mostrarOpcao);
  }

  /** Reserva outro lugar e troca o link. O anterior deixa de abrir. */
  reservarDeNovo(
    userId: string,
    id: string,
    { dia, hora }: LugarDto,
  ): Promise<PlanoSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const p = await acharProposta(tx, userId, id);
      if (p.status === 'ACEITA' || p.status === 'RESOLVIDA') {
        throw new Conflito('RESOLVIDA', 'Esse horário já foi resolvido.');
      }
      await soltar(tx, [p], 'SEM_VAGA');
      const duracao = (+p.horario.fim - +p.horario.inicio) / 60_000;
      await conferirLugar(
        tx,
        userId,
        { dia, min: emMinutos(hora), duracao },
        agora,
        { cliente: p.horario.cliente },
      );
      const vagas = await vagasPara(tx, { ...p, reservaId: null }, agora);
      const motivos = (await vagas.melhores()).find(
        (o) => o.dia === dia && o.de === emMinutos(hora),
      )?.motivos;
      await reservar(tx, p, p.horario, { dia, hora, motivos }, agora);
      return mostrarPlano(await achar(tx, userId, p.planoId), agora);
    });
  }

  async bloqueios(
    userId: string,
    { de, ate }: PeriodoDto,
  ): Promise<BloqueioSaida[]> {
    const lista = await this.prisma.bloqueio.findMany({
      where: {
        userId,
        inicio: { lt: instante(somarDias(ate, 1), 0) },
        fim: { gt: instante(de, 0) },
      },
      include: { plano: { select: { id: true } } },
      orderBy: { inicio: 'asc' },
    });
    return lista.map(mostrarBloqueio);
  }

  /** Para período sem ninguém marcado. Com gente dentro, o caminho é o plano. */
  bloquear(userId: string, dto: BloquearDto): Promise<BloqueioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const fechado = lerPeriodo(dto, agora);
      const marcados = await marcadosNoPeriodo(tx, userId, fechado, agora);
      if (marcados.length) {
        throw new Conflito(
          'TEM_HORARIOS',
          'Há gente marcada nesse período. Escolha o novo horário de cada pessoa.',
        );
      }
      await soltar(
        tx,
        await reservasNoPeriodo(tx, userId, fechado, agora),
        'SEM_VAGA',
      );
      return mostrarBloqueio(
        await fecharPeriodo(tx, userId, fechado, dto.motivo),
      );
    });
  }

  desbloquear(userId: string, id: string): Promise<BloqueioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx) => {
      const bloqueio = await tx.bloqueio.findFirst({
        where: { id, userId },
        include: { plano: { select: { id: true } } },
      });
      if (!bloqueio) throw new NotFoundException('Bloqueio não encontrado');
      // Pelo período: quem fechou o dia de novo tem mais de um plano para ele
      const { inicio, fim } = bloqueio;
      const pendentes = await tx.proposta.count({
        where: {
          plano: { userId, inicio, fim },
          status: { in: [...EM_ABERTO] },
        },
      });
      if (pendentes) {
        throw new Conflito(
          'PLANO_ABERTO',
          'Ainda há gente sem novo horário por causa deste bloqueio.',
        );
      }
      await tx.bloqueio.delete({ where: { id } });
      return mostrarBloqueio(bloqueio);
    });
  }
}

/** Fechar de novo o mesmo período é o mesmo bloqueio. */
async function fecharPeriodo(
  tx: Transacao,
  userId: string,
  periodo: { inicio: Date; fim: Date },
  motivo?: string,
) {
  const include = { plano: { select: { id: true } } };
  const igual = await tx.bloqueio.findFirst({
    where: { userId, ...periodo },
    include,
  });
  return igual
    ? tx.bloqueio.update({
        where: { id: igual.id },
        data: { motivo: motivo || undefined },
        include,
      })
    : tx.bloqueio.create({
        data: { userId, ...periodo, motivo: motivo || null },
        include,
      });
}

const mostrarBloqueio = (b: {
  id: string;
  inicio: Date;
  fim: Date;
  motivo: string | null;
  plano?: { id: string } | null;
}): BloqueioSaida => ({
  id: b.id,
  ...mostrarPeriodo(b),
  motivo: b.motivo,
  planoId: b.plano?.id ?? null,
});

async function achar(tx: Transacao, userId: string, id: string) {
  const plano = await tx.plano.findFirst({
    where: { id, userId },
    include: comPropostas,
  });
  if (!plano) throw new NotFoundException('Plano não encontrado');
  return plano;
}

async function acharProposta(
  tx: Transacao,
  userId: string,
  id: string,
): Promise<PropostaCompleta> {
  const proposta = await tx.proposta.findFirst({
    where: { id, plano: { userId } },
    include: comHorario,
  });
  if (!proposta) throw new NotFoundException('Proposta não encontrada');
  return proposta;
}

/** Grava a linha que segura a vaga e abre um link novo para a proposta. */
async function reservar(
  tx: Transacao,
  proposta: { id: string; versaoLink: number },
  original: {
    userId: string;
    clienteId: string;
    servicoId: string;
    precoCentavos: number | null;
    inicio: Date;
    fim: Date;
  },
  { dia, hora, motivos }: LugarDto & { motivos?: object[] },
  agora: Date,
) {
  const vaga = periodo({
    dia,
    min: emMinutos(hora),
    duracao: (+original.fim - +original.inicio) / 60_000,
  });
  const reserva = await tx.horario.create({
    data: {
      userId: original.userId,
      clienteId: original.clienteId,
      servicoId: original.servicoId,
      precoCentavos: original.precoCentavos,
      ...vaga,
      status: 'RESERVADO',
    },
  });
  const versaoLink = proposta.versaoLink + 1;
  await tx.proposta.update({
    where: { id: proposta.id },
    data: {
      status: 'AGUARDANDO',
      reservaId: reserva.id,
      sugeridoInicio: vaga.inicio,
      venceEm: prazo(agora, vaga.inicio),
      versaoLink,
      tokenHash: hashDe(tokenDe(proposta.id, versaoLink)),
      motivos: (motivos ?? []) as Prisma.InputJsonValue,
      abertaEm: null,
      respondidaEm: null,
    },
  });
}
