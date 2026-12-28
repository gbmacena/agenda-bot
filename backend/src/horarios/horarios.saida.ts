import type { Prisma } from '@prisma/client';
import { noBrasil } from '../common/datas';
import { EM_ABERTO } from '../planos/reservas';

export class QuemSaida {
  id!: string;
  nome!: string;
}

export class RepeticaoSaida {
  id!: string;
  /** O dia que a regra previa */
  dia!: string;
  /** @example 2 */
  intervaloSemanas!: number;
}

export class HorarioSaida {
  id!: string;
  /** @example "2027-01-15" */
  dia!: string;
  /** @example "14:00" */
  hora!: string;
  /** @example 45 */
  duracaoMin!: number;
  /** AGENDADO, SUSPENSO, RESERVADO, CANCELADO ou FALTOU */
  status!: string;
  /** Copiado do serviço ao marcar. Nulo é "sem preço" */
  precoCentavos!: number | null;
  /** Já cruzava com outro na agenda antiga */
  conflitoAntigo!: boolean;
  cliente!: QuemSaida & { telefone: string | null };
  servico!: QuemSaida;
  /** O plano que está cuidando deste horário */
  planoId!: string | null;
  /** Quando faz parte de um cliente fixo */
  serie!: RepeticaoSaida | null;
}

export class RetratoSaida {
  dia!: string;
  hora!: string;
  duracaoMin!: number;
  servico!: string | null;
}

export class MudancaSaida {
  em!: Date;
  /** PROFISSIONAL, CLIENTE ou SISTEMA */
  autor!: string;
  /** CRIADO, MOVIDO, CANCELADO, FALTOU, FALTA_DESFEITA, SUSPENSO ou IMPORTADO */
  acao!: string;
  de!: RetratoSaida | null;
  para!: RetratoSaida | null;
}

export class HorarioAbertoSaida extends HorarioSaida {
  historico!: MudancaSaida[];
}

export const comNomes = {
  cliente: true,
  servico: true,
  serie: { select: { id: true, intervaloSemanas: true } },
  reservaDe: { select: { planoId: true } },
  propostas: {
    where: { status: { in: [...EM_ABERTO] } },
    select: { planoId: true },
  },
} satisfies Prisma.HorarioInclude;

export type HorarioCompleto = Prisma.HorarioGetPayload<{
  include: typeof comNomes;
}>;

export function mostrarHorario(h: HorarioCompleto): HorarioSaida {
  const { dia, hora } = noBrasil(h.inicio);
  return {
    id: h.id,
    dia,
    hora,
    duracaoMin: (h.fim.getTime() - h.inicio.getTime()) / 60_000,
    status: h.status,
    precoCentavos: h.precoCentavos,
    conflitoAntigo: h.conflitoAntigo,
    cliente: {
      id: h.cliente.id,
      nome: h.cliente.nome,
      telefone: h.cliente.telefone,
    },
    servico: { id: h.servico.id, nome: h.servico.nome },
    planoId: h.reservaDe?.planoId ?? h.propostas[0]?.planoId ?? null,
    serie: h.serie && {
      id: h.serie.id,
      dia: h.serieDia!.toISOString().slice(0, 10),
      intervaloSemanas: h.serie.intervaloSemanas,
    },
  };
}
