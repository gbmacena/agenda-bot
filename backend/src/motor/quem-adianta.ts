import type { Dia } from '../common/datas';
import { explicar } from './explicar';
import { melhorPrimeiro, opcoesDoDia } from './opcoes';
import type { Livre, Pedido, Sugestao } from './tipos';

/**
 * Quem está marcado para depois e cabe na vaga que abriu, do melhor para o
 * pior. É o melhor lugar de cada pessoa dentro da vaga.
 */
export function quemAdianta(
  vaga: { dia: Dia; faixa: Livre; menorServico: number },
  pedidos: Pedido[],
  quantos = 5,
): Sugestao[] {
  const { dia, faixa, menorServico } = vaga;
  return pedidos
    .flatMap((p) => {
      const [melhor] = opcoesDoDia(p, dia, [faixa], menorServico);
      return melhor ? [{ p, o: melhor }] : [];
    })
    .sort((a, b) => melhorPrimeiro(a.o, b.o) || (a.p.id < b.p.id ? -1 : 1))
    .slice(0, quantos)
    .map(({ p, o }) => ({
      ...o,
      pedidoId: p.id,
      motivos: explicar(p, o, faixa, menorServico),
    }));
}
