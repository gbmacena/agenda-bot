import type { PlanoSaida, SimulacaoSaida } from '../../src/planos/planos.saida';
import type { Sessao } from './api';

/** Bloqueia o dia aceitando tudo o que o motor sugeriu. */
export async function fecharDia(
  eu: Sessao,
  dia: string,
  { menos = [] as string[] } = {},
): Promise<PlanoSaida> {
  const simulado = await eu.pedir('post', '/planos/simulacao', { dia });
  const { itens } = simulado.dados as SimulacaoSaida;
  const { dados } = await eu.pedir('post', '/planos', {
    dia,
    itens: itens.map(({ horario, para }) => ({
      horarioId: horario.id,
      para:
        para && !menos.includes(horario.id)
          ? { dia: para.dia, hora: para.hora }
          : null,
    })),
  });
  return dados;
}
