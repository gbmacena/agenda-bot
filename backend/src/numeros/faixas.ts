import type { Faixa } from '../expediente/expediente';

/** Contas com períodos. Os resultados vêm em ordem e sem se cruzar. */

export function unir(faixas: readonly Faixa[]): Faixa[] {
  const juntas: Faixa[] = [];
  for (const f of [...faixas].sort((a, b) => a.de - b.de)) {
    if (f.ate <= f.de) continue;
    const ultima = juntas.at(-1);
    if (ultima && f.de <= ultima.ate) {
      ultima.ate = Math.max(ultima.ate, f.ate);
    } else juntas.push({ de: f.de, ate: f.ate });
  }
  return juntas;
}

/** O que está nas duas. */
export function comum(a: readonly Faixa[], b: readonly Faixa[]): Faixa[] {
  const [x, y] = [unir(a), unir(b)];
  const partes: Faixa[] = [];
  for (let i = 0, j = 0; i < x.length && j < y.length; ) {
    const de = Math.max(x[i].de, y[j].de);
    const ate = Math.min(x[i].ate, y[j].ate);
    if (de < ate) partes.push({ de, ate });
    if (x[i].ate < y[j].ate) i++;
    else j++;
  }
  return partes;
}

/** O que está na primeira e não está na segunda. */
export function menos(a: readonly Faixa[], b: readonly Faixa[]): Faixa[] {
  const fora = unir(b);
  return unir(a).flatMap((f) => {
    const sobra: Faixa[] = [];
    let de = f.de;
    for (const x of fora) {
      if (x.ate <= de || x.de >= f.ate) continue;
      if (x.de > de) sobra.push({ de, ate: x.de });
      de = Math.max(de, x.ate);
    }
    if (de < f.ate) sobra.push({ de, ate: f.ate });
    return sobra;
  });
}

export const total = (faixas: readonly Faixa[]) =>
  faixas.reduce((t, f) => t + f.ate - f.de, 0);
