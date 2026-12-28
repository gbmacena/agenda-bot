import { BadRequestException, Injectable } from '@nestjs/common';
import { instante, noBrasil, somarDias } from '../common/datas';
import { PrismaService } from '../prisma/prisma.service';
import {
  lerMes,
  maisVazios,
  ocupacao,
  perdas,
  porClienteEServico,
  type Conta,
} from './calcular';
import type { NumerosSaida } from './numeros.saida';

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
      ocupacao: ocupacao(conta, mes),
      vazios: maisVazios(conta),
      perdas: perdas(conta, mes),
      ...porClienteEServico(conta, mes),
    };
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
        bloqueios: { where: passado, select: { inicio: true, fim: true } },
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
