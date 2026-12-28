import type { Prisma } from '@prisma/client';
import { diaDaSemana, emHora, noBrasil, type Dia } from '../common/datas';
import { QuemSaida } from '../horarios/horarios.saida';

export class DataSaida {
  /** @example "2027-01-15" */
  dia!: string;
  /** OK, FERIADO, BLOQUEIO ou CONFLITO */
  situacao!: string;
  /** Outra hora livre no mesmo dia, para quando a certa não dá */
  alternativa!: string | null;
}

export class SimulacaoDaSerieSaida {
  /** As datas dos próximos 90 dias */
  datas!: DataSaida[];
  foraDoExpediente!: boolean;
}

export class PuloSaida {
  id!: string;
  dia!: string;
  hora!: string;
  /** FERIADO, BLOQUEIO ou CONFLITO */
  motivo!: string;
}

export class ProximoSaida {
  horarioId!: string;
  dia!: string;
  hora!: string;
  /** O dia que a regra previa */
  serieDia!: string;
}

export class SerieSaida {
  id!: string;
  cliente!: QuemSaida;
  servico!: QuemSaida;
  primeiroDia!: string;
  /** 0 domingo a 6 sábado */
  diaSemana!: number;
  hora!: string;
  duracaoMin!: number;
  intervaloSemanas!: number;
  ate!: string | null;
  proximo!: ProximoSaida | null;
  /** Datas futuras que não viraram horário e que ninguém resolveu */
  pulos!: PuloSaida[];
}

export class SerieMudadaSaida extends SerieSaida {
  /** Dias em que ficou um horário já mexido à mão, e que a mudança respeitou */
  mantidos!: string[];
}

export const comTudo = (agora: Date) =>
  ({
    cliente: { select: { id: true, nome: true } },
    servico: { select: { id: true, nome: true } },
    pulos: {
      where: { resolvidoEm: null, dia: { gte: diaUTC(agora) } },
      orderBy: { dia: 'asc' },
    },
    horarios: {
      where: { status: 'AGENDADO', inicio: { gt: agora } },
      orderBy: { inicio: 'asc' },
      take: 1,
    },
  }) as const satisfies Prisma.SerieInclude;

const diaUTC = (agora: Date) => new Date(`${noBrasil(agora).dia}T00:00:00Z`);

type SerieCompleta = Prisma.SerieGetPayload<{
  include: ReturnType<typeof comTudo>;
}>;

const lerDia = (d: Date): Dia => d.toISOString().slice(0, 10);

export function mostrarSerie(s: SerieCompleta): SerieSaida {
  const primeiroDia = lerDia(s.primeiroDia);
  const hora = emHora(s.inicioMin);
  const [proximo] = s.horarios;
  return {
    id: s.id,
    cliente: s.cliente,
    servico: s.servico,
    primeiroDia,
    diaSemana: diaDaSemana(primeiroDia),
    hora,
    duracaoMin: s.duracaoMin,
    intervaloSemanas: s.intervaloSemanas,
    ate: s.ate && lerDia(s.ate),
    proximo: proximo
      ? {
          horarioId: proximo.id,
          dia: noBrasil(proximo.inicio).dia,
          hora: noBrasil(proximo.inicio).hora,
          serieDia: lerDia(proximo.serieDia!),
        }
      : null,
    pulos: s.pulos.map((p) => ({
      id: p.id,
      dia: lerDia(p.dia),
      hora,
      motivo: p.motivo,
    })),
  };
}
