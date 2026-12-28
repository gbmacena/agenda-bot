import { noBrasil, somarDias, type Dia } from '../common/datas';
import type { Transacao } from '../horarios/agenda-travada';
import { carregarAgenda } from '../motor/carregar-agenda';
import { habito } from '../motor/habito';
import { melhoresHorarios } from '../motor/melhores-horarios';
import { semVencidas } from '../planos/reservas';
import type { Pedido } from '../motor/tipos';
import { mostrarOpcao } from './sugestoes.saida';

/** Procura em 14 dias. Sem nada, em 30. */
const PROCURA = [14, 30];

interface Desejo {
  cliente: { id: string; nome: string };
  duracao: number;
  /** Com a hora, é o lugar que a pessoa tentou. Sem ela, vale o hábito. */
  dia: Dia;
  min?: number;
  agora: Date;
  menos?: string[];
}

export async function sugerir(
  tx: Transacao,
  userId: string,
  { cliente, duracao, dia, min, agora, menos = [] }: Desejo,
) {
  const hoje = noBrasil(agora).dia;
  const de = dia > hoje ? dia : hoje;
  const marcados = await tx.horario.findMany({
    where: {
      userId,
      clienteId: cliente.id,
      id: { notIn: menos },
      status: { in: ['AGENDADO', 'RESERVADO'] },
      fim: { gt: agora },
      ...semVencidas(agora),
    },
    select: { inicio: true },
  });
  const pedido: Pedido = {
    id: cliente.id,
    clienteId: cliente.id,
    nome: cliente.nome,
    duracao,
    dia: de,
    diasOcupados: new Set(marcados.map((h) => noBrasil(h.inicio).dia)),
    ...(min === undefined
      ? {
          tipo: 'MARCAR',
          ...habito(await ultimasVisitas(tx, userId, cliente.id, agora)),
        }
      : { tipo: 'DESEJADO', min }),
  };

  let ate = de;
  for (const dias of PROCURA) {
    ate = somarDias(de, dias - 1);
    const agenda = await carregarAgenda(tx, userId, { de, ate, agora, menos });
    const opcoes = melhoresHorarios(agenda, pedido);
    if (opcoes.length) return { ate, opcoes: opcoes.map(mostrarOpcao) };
  }
  return { ate, opcoes: [] };
}

async function ultimasVisitas(
  tx: Transacao,
  userId: string,
  clienteId: string,
  agora: Date,
) {
  const visitas = await tx.horario.findMany({
    where: { userId, clienteId, status: 'AGENDADO', fim: { lte: agora } },
    select: { inicio: true },
    orderBy: { inicio: 'desc' },
    take: 6,
  });
  return visitas.map((v) => noBrasil(v.inicio));
}
