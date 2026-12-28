import type { Cliente, Horario, Servico } from '@prisma/client';
import { noBrasil } from '../common/datas';

export class QuemSaida {
  id!: string;
  nome!: string;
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
}

export const comNomes = { cliente: true, servico: true } as const;

type Completo = Horario & { cliente: Cliente; servico: Servico };

export function mostrarHorario(h: Completo): HorarioSaida {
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
  };
}
