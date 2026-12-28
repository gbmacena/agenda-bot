import { diasEntre, type Dia } from '../common/datas';

const INTERVALOS = 5;
const MINIMO_DE_VISITAS = 3;
const NO_MAXIMO = 365;

/**
 * Quem vinha com regularidade e parou. Compara cada pessoa com ela mesma: quem
 * vem a cada 60 dias não sumiu com 45. Um dia futuro é volta marcada.
 */
export function sumiu(visitas: Dia[], hoje: Dia) {
  const dias = [...new Set(visitas)].sort().slice(-(INTERVALOS + 1));
  if (dias.length < MINIMO_DE_VISITAS) return null;
  const intervalos = dias
    .slice(1)
    .map((dia, i) => diasEntre(dias[i], dia))
    .sort((a, b) => a - b);
  const meio = intervalos.length >> 1;
  const mediana =
    intervalos.length % 2
      ? intervalos[meio]
      : Math.round((intervalos[meio - 1] + intervalos[meio]) / 2);
  const ultima = dias.at(-1)!;
  const semVir = diasEntre(ultima, hoje);
  const limite = Math.max(1.5 * mediana, mediana + 7);
  if (semVir <= limite || semVir > NO_MAXIMO) return null;
  return { ultima, aCada: mediana, semVir };
}
