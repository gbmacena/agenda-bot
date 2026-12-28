import { meiaNoiteUTC, somarDias, type Dia } from './datas';

const FIXOS: Record<string, string> = {
  '01-01': 'Confraternização Universal',
  '04-21': 'Tiradentes',
  '05-01': 'Dia do Trabalho',
  '09-07': 'Independência',
  '10-12': 'Nossa Senhora Aparecida',
  '11-02': 'Finados',
  '11-15': 'Proclamação da República',
  '12-25': 'Natal',
};

/** O nome do feriado nacional, ou null. Ponto facultativo e feriado local não entram. */
export function feriado(dia: Dia): string | null {
  const ano = meiaNoiteUTC(dia).getUTCFullYear();
  // Feriado nacional pela Lei 14.759, de dezembro de 2023
  if (dia.endsWith('-11-20') && ano >= 2024) return 'Consciência Negra';
  if (dia === somarDias(pascoa(ano), -2)) return 'Sexta-feira Santa';
  return FIXOS[dia.slice(5)] ?? null;
}

/** Domingo de Páscoa pelo algoritmo de Meeus, Jones e Butcher. */
export function pascoa(ano: number): Dia {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
