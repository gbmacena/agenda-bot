import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Origem } from '@prisma/client';
import { Conflito } from '../common/conflito';
import {
  DIA_MIN,
  diasEntre,
  emMinutos,
  instante,
  somarDias,
} from '../common/datas';
import { resolverAMao, semVencidas } from '../planos/reservas';
import { PrismaService } from '../prisma/prisma.service';
import { comAgendaTravada, type Transacao } from './agenda-travada';
import { registrar } from './historico';
import type { MarcarDto, MudarHorarioDto, PeriodoDto } from './horarios.dto';
import {
  comNomes,
  mostrarHorario,
  type HorarioAbertoSaida,
  type HorarioSaida,
  type RetratoSaida,
} from './horarios.saida';
import { conferirLugar, lugarDe, periodo, type Lugar } from './regras';

@Injectable()
export class HorariosService {
  constructor(private prisma: PrismaService) {}

  async listar(userId: string, { de, ate }: PeriodoDto) {
    const dias = diasEntre(de, ate) + 1;
    if (dias < 1 || dias > 92) {
      throw new BadRequestException('Peça de 1 a 92 dias por vez.');
    }
    const horarios = await this.prisma.horario.findMany({
      where: {
        userId,
        inicio: { gte: instante(de, 0), lt: instante(somarDias(ate, 1), 0) },
        ...semVencidas(new Date()),
      },
      include: comNomes,
      orderBy: [{ inicio: 'asc' }, { id: 'asc' }],
    });
    return horarios.map(mostrarHorario);
  }

  async abrir(userId: string, id: string): Promise<HorarioAbertoSaida> {
    const horario = await this.prisma.horario.findFirst({
      where: { id, userId },
      include: { ...comNomes, historico: { orderBy: { em: 'desc' } } },
    });
    if (!horario) throw naoExiste();

    const servicos = await this.prisma.servico.findMany({ where: { userId } });
    const nomes = new Map(servicos.map((s) => [s.id, s.nome]));
    const ler = (retrato: unknown): RetratoSaida | null => {
      const r = retrato as (RetratoSaida & { servicoId: string }) | null;
      return r?.dia
        ? {
            dia: r.dia,
            hora: r.hora,
            duracaoMin: r.duracaoMin,
            servico: nomes.get(r.servicoId) ?? null,
          }
        : null;
    };
    return {
      ...mostrarHorario(horario),
      historico: horario.historico.map((m) => ({
        em: m.em,
        autor: m.autor,
        acao: m.acao,
        de: ler(m.de),
        para: ler(m.para),
      })),
    };
  }

  marcar(userId: string, dto: MarcarDto): Promise<HorarioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const cliente = await tx.cliente.findFirst({
        where: { id: dto.clienteId, userId },
      });
      if (!cliente) throw new NotFoundException('Cliente não encontrado');
      const servico = await acharServico(tx, userId, dto.servicoId);
      if (cliente.arquivadoEm || servico.arquivadoEm) {
        throw new Conflito(
          'ARQUIVADO',
          `${cliente.arquivadoEm ? cliente.nome : servico.nome} está em arquivados.`,
        );
      }

      const lugar = noMesmoDia({
        dia: dto.dia,
        min: emMinutos(dto.hora),
        duracao: dto.duracaoMin ?? servico.duracaoMin,
      });
      await conferirLugar(tx, userId, lugar, agora, {
        mesmoAssim: dto.mesmoAssim,
        cliente,
      });
      const horario = await tx.horario.create({
        data: {
          userId,
          clienteId: cliente.id,
          servicoId: servico.id,
          precoCentavos: servico.precoCentavos,
          ...periodo(lugar),
        },
        include: comNomes,
      });
      await registrar(
        tx,
        horario.id,
        'PROFISSIONAL',
        'CRIADO',
        undefined,
        horario,
      );
      return mostrarHorario(horario);
    });
  }

  mudar(
    userId: string,
    id: string,
    dto: MudarHorarioDto,
  ): Promise<HorarioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const antes = await achar(tx, userId, id);
      if (antes.status === 'CANCELADO') throw cancelado();
      // Suspenso não tem dia valendo: pode ser remarcado mesmo depois
      if (antes.status !== 'SUSPENSO' && antes.inicio <= agora) {
        throw jaPassou();
      }
      // Antes de conferir: a vaga reservada para a pessoa pode ser a escolhida
      if (antes.status === 'SUSPENSO') await resolverAMao(tx, id);

      const troca =
        dto.servicoId !== undefined && dto.servicoId !== antes.servicoId
          ? await acharServico(tx, userId, dto.servicoId)
          : null;
      const atual = lugarDe(antes);
      const lugar = noMesmoDia({
        dia: dto.dia ?? atual.dia,
        min: dto.hora === undefined ? atual.min : emMinutos(dto.hora),
        duracao: dto.duracaoMin ?? troca?.duracaoMin ?? atual.duracao,
      });
      const { inicio, fim } = periodo(lugar);
      const mudouDeLugar = +inicio !== +antes.inicio || +fim !== +antes.fim;
      if (mudouDeLugar || antes.status === 'SUSPENSO') {
        await conferirLugar(tx, userId, lugar, agora, {
          mesmoAssim: dto.mesmoAssim,
          menos: [id],
          cliente: antes.cliente,
        });
      }

      const depois = await tx.horario.update({
        where: { id },
        data: {
          inicio,
          fim,
          status: 'AGENDADO',
          conflitoAntigo: mudouDeLugar ? false : undefined,
          mexido: antes.serieId !== null,
          ...(troca && {
            servicoId: troca.id,
            precoCentavos: troca.precoCentavos,
          }),
        },
        include: comNomes,
      });
      await registrar(tx, id, 'PROFISSIONAL', 'MOVIDO', antes, depois);
      return mostrarHorario(depois);
    });
  }

  cancelar(userId: string, id: string, quem: Origem): Promise<HorarioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const antes = await achar(tx, userId, id);
      if (antes.status === 'CANCELADO') {
        throw new Conflito('JA_CANCELADO', 'Esse horário já foi desmarcado.');
      }
      const suspenso = antes.status === 'SUSPENSO';
      if (!suspenso && antes.inicio <= agora) throw jaPassou();
      if (suspenso) await resolverAMao(tx, id);

      await registrar(
        tx,
        id,
        suspenso ? 'PROFISSIONAL' : quem,
        'CANCELADO',
        antes,
      );
      const depois = await tx.horario.update({
        where: { id },
        data: {
          status: 'CANCELADO',
          canceladoEm: agora,
          // Quem estava suspenso só ficou assim porque o profissional bloqueou
          canceladoPor: suspenso ? 'PROFISSIONAL' : quem,
          conflitoAntigo: false,
          mexido: antes.serieId !== null,
        },
        include: comNomes,
      });
      return mostrarHorario(depois);
    });
  }

  /** Repetir não muda nada. */
  faltou(userId: string, id: string): Promise<HorarioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const antes = await achar(tx, userId, id);
      if (antes.status === 'FALTOU') return mostrarHorario(antes);
      if (antes.status !== 'AGENDADO') {
        throw new Conflito('CANCELADO', 'Esse horário não está valendo.');
      }
      if (antes.inicio > agora) {
        throw new Conflito(
          'AINDA_NAO_COMECOU',
          'Esse horário ainda não começou.',
        );
      }
      await registrar(tx, id, 'PROFISSIONAL', 'FALTOU', antes);
      return mostrarHorario(
        await tx.horario.update({
          where: { id },
          data: { status: 'FALTOU' },
          include: comNomes,
        }),
      );
    });
  }

  desfazerFalta(userId: string, id: string): Promise<HorarioSaida> {
    return comAgendaTravada(this.prisma, userId, async (tx) => {
      const antes = await achar(tx, userId, id);
      if (antes.status !== 'FALTOU') return mostrarHorario(antes);
      await registrar(tx, id, 'PROFISSIONAL', 'FALTA_DESFEITA', antes);
      // Se outro entrou no lugar, a restrição do banco devolve OCUPADO
      return mostrarHorario(
        await tx.horario.update({
          where: { id },
          data: { status: 'AGENDADO' },
          include: comNomes,
        }),
      );
    });
  }
}

const naoExiste = () => new NotFoundException('Horário não encontrado');
const jaPassou = () => new Conflito('JA_PASSOU', 'Esse horário já passou.');
const cancelado = () =>
  new Conflito('CANCELADO', 'Esse horário foi desmarcado.');

/** Vaga reservada não se mexe por aqui: quem cuida dela é o plano. */
async function achar(tx: Transacao, userId: string, id: string) {
  const horario = await tx.horario.findFirst({
    where: { id, userId, status: { not: 'RESERVADO' } },
    include: comNomes,
  });
  if (!horario) throw naoExiste();
  return horario;
}

async function acharServico(tx: Transacao, userId: string, id: string) {
  const servico = await tx.servico.findFirst({ where: { id, userId } });
  if (!servico) throw new NotFoundException('Serviço não encontrado');
  return servico;
}

function noMesmoDia(lugar: Lugar) {
  if (lugar.min + lugar.duracao > DIA_MIN) {
    throw new BadRequestException('O horário precisa terminar no mesmo dia.');
  }
  return lugar;
}
