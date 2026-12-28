import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Cliente } from '@prisma/client';
import { Conflito } from '../common/conflito';
import { noBrasil } from '../common/datas';
import {
  comAgendaTravada,
  OCUPAM,
  type Transacao,
} from '../horarios/agenda-travada';
import { comNomes, mostrarHorario } from '../horarios/horarios.saida';
import { proximaData } from '../series/datas-da-serie';
import { regraDe } from '../series/gerar';
import { PrismaService } from '../prisma/prisma.service';
import type {
  ListarClientesDto,
  MudarClienteDto,
  NovoClienteDto,
} from './clientes.dto';
import type {
  ClienteAbertoSaida,
  ClienteDaListaSaida,
  ClienteSaida,
  JuncaoSaida,
} from './clientes.saida';

const mostrar = (c: Cliente): ClienteSaida => ({
  id: c.id,
  nome: c.nome,
  telefone: c.telefone,
  arquivado: c.arquivadoEm !== null,
});

@Injectable()
export class ClientesService {
  constructor(private prisma: PrismaService) {}

  async listar(
    userId: string,
    { busca, arquivados }: ListarClientesDto,
  ): Promise<ClienteDaListaSaida[]> {
    const agora = new Date();
    const linhas = await this.prisma.$queryRaw<
      (Cliente & { ultima: Date | null; proximo: Date | null })[]
    >`
      SELECT c.*,
        max(h."inicio") FILTER (WHERE h."fim" <= ${agora}) AS "ultima",
        min(h."inicio") FILTER (WHERE h."inicio" > ${agora}) AS "proximo"
      FROM "Cliente" c
      LEFT JOIN "Schedule" h ON h."clienteId" = c."id" AND h."status" = 'AGENDADO'
      WHERE c."userId" = ${userId}
        AND (c."arquivadoEm" IS NOT NULL) = ${arquivados ?? false}
        ${busca ? Prisma.sql`AND strpos(lower(c."nome"), lower(${busca.trim()})) > 0` : Prisma.empty}
      GROUP BY c."id"
      ORDER BY lower(c."nome"), c."id"`;

    return linhas.map((c) => ({
      ...mostrar(c),
      ultimaVisita: c.ultima && noBrasil(c.ultima).dia,
      proximo:
        c.proximo && `${noBrasil(c.proximo).dia} ${noBrasil(c.proximo).hora}`,
    }));
  }

  async criar(userId: string, dto: NovoClienteDto) {
    return mostrar(
      await this.prisma.cliente.create({
        data: { userId, nome: dto.nome, telefone: dto.telefone },
      }),
    );
  }

  async abrir(userId: string, id: string): Promise<ClienteAbertoSaida> {
    const cliente = await this.prisma.cliente.findFirst({
      where: { id, userId },
      include: {
        horarios: {
          where: { status: { not: 'RESERVADO' } },
          include: comNomes,
          orderBy: { inicio: 'desc' },
          take: 50,
        },
      },
    });
    if (!cliente) throw new NotFoundException('Cliente não encontrado');
    return {
      ...mostrar(cliente),
      horarios: cliente.horarios.map(mostrarHorario),
    };
  }

  /** Com a agenda travada, para não arquivar quem está sendo marcado agora. */
  mudar(userId: string, id: string, dto: MudarClienteDto) {
    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      const cliente = await achar(tx, userId, id);
      if (dto.arquivado && !cliente.arquivadoEm) {
        const futuros = await tx.horario.count({
          where: {
            clienteId: id,
            OR: [
              { status: { in: [...OCUPAM] }, inicio: { gt: agora } },
              { status: 'SUSPENSO' },
            ],
          },
        });
        const series = await tx.serie.findMany({ where: { clienteId: id } });
        const fixo = series.some((s) =>
          proximaData(regraDe(s), noBrasil(agora).dia, agora),
        );
        if (futuros || fixo) {
          throw new Conflito(
            'TEM_HORARIO_FUTURO',
            'Este cliente ainda tem horário marcado. Desmarque antes de arquivar.',
          );
        }
      }
      return mostrar(
        await tx.cliente.update({
          where: { id },
          data: {
            nome: dto.nome,
            telefone: dto.telefone,
            arquivadoEm:
              dto.arquivado === undefined
                ? undefined
                : dto.arquivado
                  ? (cliente.arquivadoEm ?? agora)
                  : null,
          },
        }),
      );
    });
  }

  /** O outro cadastro deixa de existir. Não volta atrás. */
  juntar(userId: string, id: string, outroId: string): Promise<JuncaoSaida> {
    if (id === outroId) {
      throw new BadRequestException('Escolha dois cadastros diferentes.');
    }
    return comAgendaTravada(this.prisma, userId, async (tx) => {
      const fica = await achar(tx, userId, id);
      const sai = await achar(tx, userId, outroId);
      const { count } = await tx.horario.updateMany({
        where: { clienteId: outroId },
        data: { clienteId: id },
      });
      await tx.serie.updateMany({
        where: { clienteId: outroId },
        data: { clienteId: id },
      });
      await tx.cliente.delete({ where: { id: outroId } });
      const junto = await tx.cliente.update({
        where: { id },
        data: {
          telefone: fica.telefone ?? sai.telefone,
          // Quem estava em uso pode ter horário marcado: não vai para arquivados
          arquivadoEm: sai.arquivadoEm && fica.arquivadoEm,
        },
      });
      return { ...mostrar(junto), horariosMovidos: count };
    });
  }
}

async function achar(tx: Transacao, userId: string, id: string) {
  const cliente = await tx.cliente.findFirst({ where: { id, userId } });
  if (!cliente) throw new NotFoundException('Cliente não encontrado');
  return cliente;
}
