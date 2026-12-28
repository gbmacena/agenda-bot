import { BadRequestException, Injectable } from '@nestjs/common';
import { instante, meiaNoiteUTC, noBrasil, somarDias } from '../common/datas';
import { diaFalado } from '../common/texto';
import { PrismaService } from '../prisma/prisma.service';
import { sugerir } from '../sugestoes/sugerir';
import {
  lerMes,
  maisVazios,
  ocupacao,
  perdas,
  porClienteEServico,
  type Conta,
} from './calcular';
import type { NumerosSaida, SumidosSaida } from './numeros.saida';
import { sumiu } from './sumiram';

/** Cada pessoa da lista custa uma busca de horários. */
const QUANTOS_SUMIDOS = 10;

@Injectable()
export class NumerosService {
  constructor(private prisma: PrismaService) {}

  /** Só lê. Só conta o que já passou. */
  async doMes(
    userId: string,
    texto: string,
    agora = new Date(),
  ): Promise<NumerosSaida> {
    const mes = lerMes(texto);
    if (mes.de > noBrasil(agora).dia) {
      throw new BadRequestException('Esse mês ainda não começou.');
    }
    const conta = await this.ler(userId, mes.de, agora);
    return {
      mes: texto,
      desde: conta.inicioDeUso.slice(0, 7),
      ocupacao: ocupacao(conta, mes),
      vazios: maisVazios(conta),
      perdas: perdas(conta, mes),
      ...porClienteEServico(conta, mes),
    };
  }

  /** Não depende do mês: é sobre hoje. */
  async sumidos(userId: string, agora = new Date()): Promise<SumidosSaida> {
    const hoje = noBrasil(agora).dia;
    const clientes = await this.prisma.cliente.findMany({
      where: {
        userId,
        arquivadoEm: null,
        // Suspenso espera um novo horário: não sumiu. Reserva sempre tem um
        horarios: { none: { status: 'SUSPENSO' } },
        series: {
          none: { OR: [{ ate: null }, { ate: { gte: meiaNoiteUTC(hoje) } }] },
        },
      },
      include: {
        // Com os futuros: quem já vai voltar não sumiu
        horarios: {
          where: { status: 'AGENDADO' },
          select: {
            inicio: true,
            servicoId: true,
            servico: { select: { duracaoMin: true } },
          },
          orderBy: { inicio: 'desc' },
        },
      },
    });
    const todos = clientes
      .flatMap((c) => {
        const visto = sumiu(
          c.horarios.map((h) => noBrasil(h.inicio).dia),
          hoje,
        );
        return visto ? [{ ...c, ...visto }] : [];
      })
      .sort(
        (a, b) =>
          b.semVir / b.aCada - a.semVir / a.aCada ||
          a.nome.localeCompare(b.nome, 'pt-BR'),
      );
    const lista = await Promise.all(
      todos.slice(0, QUANTOS_SUMIDOS).map(async (c) => {
        const { opcoes } = await sugerir(this.prisma, userId, {
          cliente: c,
          duracao: c.horarios[0].servico.duracaoMin,
          dia: hoje,
          agora,
        });
        return {
          id: c.id,
          nome: c.nome,
          telefone: c.telefone,
          servicoId: c.horarios[0].servicoId,
          ultimaVisita: c.ultima,
          aCada: c.aCada,
          semVir: c.semVir,
          mensagem: chamar(c.nome, opcoes.slice(0, 2)),
        };
      }),
    );
    return { total: todos.length, lista };
  }

  private async ler(userId: string, de: string, agora: Date): Promise<Conta> {
    // O mês anterior inteiro, ou as 8 semanas dos dias mais vazios
    const mesPassado = `${somarDias(de, -1).slice(0, 7)}-01`;
    const semanas = somarDias(noBrasil(agora).dia, -63);
    const desde = instante(mesPassado < semanas ? mesPassado : semanas, 0);
    const passado = { inicio: { lt: agora }, fim: { gt: desde } };
    const conta = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        createdAt: true,
        atendeFeriado: true,
        expedientes: true,
        bloqueios: {
          where: passado,
          select: { inicio: true, fim: true, criadoEm: true },
        },
        horarios: {
          where: {
            ...passado,
            status: { in: ['AGENDADO', 'FALTOU', 'CANCELADO'] },
          },
          include: {
            cliente: { select: { id: true, nome: true } },
            servico: { select: { id: true, nome: true } },
          },
          orderBy: [{ inicio: 'asc' }, { id: 'asc' }],
        },
      },
    });
    const primeiro = await this.prisma.horario.findFirst({
      where: { userId },
      orderBy: { inicio: 'asc' },
      select: { inicio: true },
    });
    const { createdAt, ...resto } = conta;
    const comeco =
      primeiro && primeiro.inicio < createdAt ? primeiro.inicio : createdAt;
    return { ...resto, agora, inicioDeUso: noBrasil(comeco).dia };
  }
}

function chamar(nome: string, opcoes: { dia: string; hora: string }[]) {
  const lugares = opcoes.map((o) => `${diaFalado(o.dia)}, às ${o.hora}`);
  const convite = lugares.length
    ? `Tenho horário ${lugares.join(' ou ')}. ${lugares.length > 1 ? 'Algum serve' : 'Serve'} para você?`
    : 'Quer marcar um horário?';
  return `Oi, ${nome}! Faz um tempo que você não vem. ${convite}`;
}
