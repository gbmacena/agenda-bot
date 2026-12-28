import type { Dia } from '../common/datas';
import { explicar } from './explicar';
import { melhorPrimeiro, opcoesDoDia } from './opcoes';
import type { Livre, Pedido, Sugestao } from './tipos';

/**
 * Quem está marcado para depois e cabe na vaga que abriu, do melhor para o
 * pior. É o melhor lugar de cada pessoa dentro da vaga.
 *
 * Quem vem logo depois da vaga deixa o próprio lugar ao adiantar: para essa
 * pessoa, o espaço em volta é o de `semEle`, e não encosta nela mesma.
 */
export function quemAdianta(
  vaga: {
    dia: Dia;
    faixa: Livre;
    menorServico: number;
    semEle?: ReadonlyMap<string, Livre>;
  },
  pedidos: Pedido[],
  quantos = 5,
): Sugestao[] {
  const { dia, faixa, menorServico, semEle } = vaga;
  return pedidos
    .flatMap((p) => {
      const espaco = semEle?.get(p.id) ?? faixa;
      const melhor = opcoesDoDia(p, dia, [espaco], menorServico).find(
        (o) => faixa.de <= o.de && o.ate <= faixa.ate,
      );
      return melhor ? [{ p, o: melhor, espaco }] : [];
    })
    .sort((a, b) => melhorPrimeiro(a.o, b.o) || (a.p.id < b.p.id ? -1 : 1))
    .slice(0, quantos)
    .map(({ p, o, espaco }) => ({
      ...o,
      pedidoId: p.id,
      motivos: explicar(p, o, espaco, menorServico),
    }));
}
