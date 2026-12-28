import type { Prisma } from '@prisma/client';
import { noBrasil, type Dia } from '../common/datas';
import type { Transacao } from '../horarios/agenda-travada';
import { comNomes } from '../horarios/horarios.saida';
import { lugarDe } from '../horarios/regras';
import { carregarAgenda } from '../motor/carregar-agenda';
import { melhoresHorarios } from '../motor/melhores-horarios';
import { limitesDaBusca } from '../motor/plano';
import type { Pedido, Sugestao } from '../motor/tipos';
import { diasDosOutros } from './montar';

export const comHorario = {
  horario: { include: comNomes },
  plano: { include: { user: true } },
} as const satisfies Prisma.PropostaInclude;

export type PropostaCompleta = Prisma.PropostaGetPayload<{
  include: typeof comHorario;
}>;

/**
 * Onde esta pessoa ainda cabe, com as mesmas regras do plano. A reserva dela
 * conta como livre. Serve ao profissional, que escolhe por ela, e ao link.
 */
export async function vagasPara(
  tx: Transacao,
  p: PropostaCompleta,
  agora: Date,
  antecedencia?: number,
) {
  const { userId } = p.plano;
  const busca = limitesDaBusca(noBrasil(p.plano.inicio).dia);
  const carregar = (ate: Dia) =>
    carregarAgenda(tx, userId, {
      de: noBrasil(agora).dia,
      ate,
      agora,
      antecedencia,
      menos: p.reservaId ? [p.reservaId] : [],
    });
  const outros = await diasDosOutros(
    tx,
    userId,
    [p.horario],
    agora,
    p.reservaId,
  );
  const pedido: Pedido = {
    ...lugarDe({
      inicio: p.originalInicio,
      fim: new Date(
        p.originalInicio.getTime() + +p.horario.fim - +p.horario.inicio,
      ),
    }),
    id: p.horarioId,
    clienteId: p.horario.clienteId,
    nome: p.horario.cliente.nome,
    tipo: 'MOVER',
    fixo: p.horario.serieId !== null,
    diasOcupados: outros.get(p.horario.clienteId),
  };

  return {
    /** As melhores, sem repetir a que já está reservada. */
    async melhores(quantas = 6): Promise<Sugestao[]> {
      for (const ate of [busca.ultimoDia, busca.ultimoRecurso]) {
        const agenda = await carregar(ate);
        const reservada =
          p.reservaId && p.sugeridoInicio ? noBrasil(p.sugeridoInicio) : null;
        const lista = melhoresHorarios(agenda, pedido, quantas + 1).filter(
          (o) => o.dia !== reservada?.dia || o.de !== reservada.min,
        );
        if (lista.length) return lista.slice(0, quantas);
      }
      return [];
    },

    /** O lugar está livre e dentro das regras? Vale para qualquer pedido forjado. */
    async cabe({ dia, min }: { dia: Dia; min: number }) {
      if (dia > busca.ultimoRecurso || min % 5) return false;
      if (pedido.diasOcupados?.has(dia)) return false;
      const livres = (await carregar(busca.ultimoRecurso)).livres.get(dia);
      return !!livres?.some(
        (f) => f.de <= min && min + pedido.duracao <= f.ate,
      );
    },
  };
}
