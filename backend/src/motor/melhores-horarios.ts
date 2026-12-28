import { explicar, faixaDe } from './explicar';
import { melhorPrimeiro, mesmoTurno, opcoesDoDia } from './opcoes';
import type { Agenda, Opcao, Pedido, Sugestao } from './tipos';

/**
 * Os melhores lugares para um pedido, no máximo um por turno de cada dia: três
 * opções de verdade, e não 08:00, 08:15 e 08:30.
 */
export function melhoresHorarios(
  { livres, menorServico }: Agenda,
  pedido: Pedido,
  quantos = 3,
): Sugestao[] {
  const todas = [...livres].flatMap(([dia, faixas]) =>
    opcoesDoDia(pedido, dia, faixas, menorServico),
  );
  const escolhidas: Opcao[] = [];
  for (const o of todas.sort(melhorPrimeiro)) {
    if (escolhidas.length === quantos) break;
    if (escolhidas.some((e) => e.dia === o.dia && mesmoTurno(e.de, o.de))) {
      continue;
    }
    escolhidas.push(o);
  }
  return escolhidas.map((o) => ({
    ...o,
    pedidoId: pedido.id,
    motivos: explicar(pedido, o, faixaDe(livres.get(o.dia)!, o), menorServico),
  }));
}
