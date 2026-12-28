import { diaDaSemana, type Dia } from '../common/datas';

interface Visita {
  dia: Dia;
  min: number;
}

/**
 * Quando a pessoa costuma vir, pelas últimas 6 visitas. Com menos de 3, ou sem
 * repetição de verdade, não há costume: nem conta, nem aparece como motivo.
 */
export function habito(visitas: Visita[]) {
  if (visitas.length < 3) return {};
  const ultimas = [...visitas]
    .sort((a, b) => (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : b.min - a.min))
    .slice(0, 6);
  const metade = ultimas.length / 2;

  const horas = ultimas.map((v) => v.min).sort((a, b) => a - b);
  const meio = Math.floor(horas.length / 2);
  const mediana =
    horas.length % 2
      ? horas[meio]
      : Math.round((horas[meio - 1] + horas[meio]) / 2);
  const perto = horas.filter((h) => Math.abs(h - mediana) <= 60).length;

  const vezes = new Map<number, number>();
  for (const v of ultimas) {
    const d = diaDaSemana(v.dia);
    vezes.set(d, (vezes.get(d) ?? 0) + 1);
  }
  // No empate, o da visita mais recente, que entrou primeiro
  const [semana, quantas] = [...vezes].sort((a, b) => b[1] - a[1])[0];

  return {
    min: perto > metade ? mediana : undefined,
    diaSemanaHabitual: quantas > metade ? semana : undefined,
  };
}
