import { BadRequestException, Injectable } from '@nestjs/common';
import type { Expediente } from '@prisma/client';
import {
  agoraNoBrasil,
  emHora,
  emMinutos,
  instante,
  meiaNoiteUTC,
  noBrasil,
} from '../common/datas';
import { comAgendaTravada } from '../horarios/agenda-travada';
import { comNomes, mostrarHorario } from '../horarios/horarios.saida';
import { PrismaService } from '../prisma/prisma.service';
import { dentroDoExpediente, faixasDoDia, versaoDoDia } from './expediente';
import type { MudarExpedienteDto } from './expediente.dto';
import type {
  ExpedienteMudadoSaida,
  ExpedienteSaida,
  VersaoSaida,
} from './expediente.saida';

@Injectable()
export class ExpedienteService {
  constructor(private prisma: PrismaService) {}

  async ver(userId: string): Promise<ExpedienteSaida> {
    return mostrar(
      await this.prisma.expediente.findMany({ where: { userId } }),
    );
  }

  /** Não mexe em nada marcado: só diz quem ficou fora do novo expediente. */
  mudar(
    userId: string,
    dto: MudarExpedienteDto,
  ): Promise<ExpedienteMudadoSaida> {
    if (dto.valeDesde < agoraNoBrasil().dia) {
      throw new BadRequestException('O expediente muda de hoje em diante.');
    }
    const faixas = conferir(dto);
    const valeDesde = meiaNoiteUTC(dto.valeDesde);

    return comAgendaTravada(this.prisma, userId, async (tx, agora) => {
      // A versão nova vale dali em diante, então derruba as que viriam depois
      await tx.expediente.deleteMany({
        where: { userId, valeDesde: { gte: valeDesde } },
      });
      await tx.expediente.createMany({
        data: faixas.length
          ? faixas.map((f) => ({ ...f, userId, valeDesde }))
          : [{ userId, valeDesde }],
      });

      const linhas = await tx.expediente.findMany({ where: { userId } });
      const inicioDaVersao = instante(dto.valeDesde, 0);
      const futuros = await tx.horario.findMany({
        where: {
          userId,
          status: 'AGENDADO',
          inicio: { gt: agora, gte: inicioDaVersao },
        },
        include: comNomes,
        orderBy: { inicio: 'asc' },
      });
      return {
        ...mostrar(linhas),
        ficaramFora: futuros
          .filter((h) => !cabe(linhas, h))
          .map(mostrarHorario),
      };
    });
  }
}

const cabe = (linhas: Expediente[], h: { inicio: Date; fim: Date }) => {
  const { dia, min } = noBrasil(h.inicio);
  const ate = min + (h.fim.getTime() - h.inicio.getTime()) / 60_000;
  return dentroDoExpediente(faixasDoDia(linhas, dia), min, ate);
};

/** De "08:00" para minutos, recusando período invertido, cruzado ou dia repetido. */
function conferir({ dias }: MudarExpedienteDto) {
  if (new Set(dias.map((d) => d.diaSemana)).size < dias.length) {
    throw new BadRequestException('Cada dia da semana aparece uma vez só.');
  }
  return dias.flatMap(({ diaSemana, faixas }) => {
    const linhas = faixas
      .map((f) => ({
        diaSemana,
        deMin: emMinutos(f.de),
        ateMin: emMinutos(f.ate),
      }))
      .sort((a, b) => a.deMin - b.deMin);
    linhas.forEach((l, i) => {
      if (l.ateMin <= l.deMin) {
        throw new BadRequestException(
          'O fim de cada período vem depois do começo.',
        );
      }
      if (i > 0 && l.deMin < linhas[i - 1].ateMin) {
        throw new BadRequestException(
          'Há dois períodos que se cruzam no mesmo dia.',
        );
      }
    });
    return linhas;
  });
}

function mostrar(linhas: Expediente[]): ExpedienteSaida {
  const hoje = agoraNoBrasil().dia;
  const dia = (l: Expediente) => l.valeDesde.toISOString().slice(0, 10);
  const depois = linhas.map(dia).filter((d) => d > hoje);
  const futura = depois.sort()[0];
  return {
    atual: versao(versaoDoDia(linhas, hoje)),
    futura: futura ? versao(linhas.filter((l) => dia(l) === futura)) : null,
  };
}

function versao(linhas: Expediente[]): VersaoSaida {
  const comHora = linhas.filter((l) => l.diaSemana !== null);
  return {
    valeDesde: (linhas[0]?.valeDesde ?? new Date()).toISOString().slice(0, 10),
    dias: [...new Set(comHora.map((l) => l.diaSemana!))].sort().map((d) => ({
      diaSemana: d,
      faixas: comHora
        .filter((l) => l.diaSemana === d)
        .sort((a, b) => a.deMin! - b.deMin!)
        .map((l) => ({ de: emHora(l.deMin!), ate: emHora(l.ateMin!) })),
    })),
  };
}
