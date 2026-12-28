import type { Autor, Horario } from '@prisma/client';
import { noBrasil } from '../common/datas';
import type { Transacao } from './agenda-travada';

export type Acao =
  | 'CRIADO'
  | 'MOVIDO'
  | 'CANCELADO'
  | 'FALTOU'
  | 'FALTA_DESFEITA'
  | 'SUSPENSO';

type Retrato = Pick<Horario, 'inicio' | 'fim' | 'servicoId' | 'precoCentavos'>;

/** Guarda o dia e a hora como se leem, para o histórico não depender de conta. */
export const retrato = (h: Retrato) => {
  const { dia, hora } = noBrasil(h.inicio);
  return {
    dia,
    hora,
    duracaoMin: (h.fim.getTime() - h.inicio.getTime()) / 60_000,
    servicoId: h.servicoId,
    precoCentavos: h.precoCentavos,
  };
};

export const registrar = (
  tx: Transacao,
  horarioId: string,
  autor: Autor,
  acao: Acao,
  de?: Retrato,
  para?: Retrato,
) =>
  tx.historico.create({
    data: {
      horarioId,
      autor,
      acao,
      de: de && retrato(de),
      para: para && retrato(para),
    },
  });
