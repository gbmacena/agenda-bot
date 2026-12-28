import { emMinutos } from '../../src/common/datas';
import type { Agenda, Pedido, Sugestao } from '../../src/motor/tipos';

/** Confere o texto do motivo contra o lugar, lendo o próprio texto. */
export function verdade(
  m: { codigo: string; texto: string },
  o: Sugestao,
  p: Pedido,
  { livres, menorServico }: Agenda,
) {
  const faixa = livres.get(o.dia)!.find((l) => l.de <= o.de && o.ate <= l.ate)!;
  const horas = [...m.texto.matchAll(/\d\d:\d\d/g)].map(([h]) => emMinutos(h));
  const sobras = [o.de - faixa.de, faixa.ate - o.ate];
  const buraco = sobras.some((s) => s > 0 && s < menorServico);
  const turno = (x: number) => (x < 720 ? 0 : x < 1080 ? 1 : 2);
  switch (m.codigo) {
    case 'PREENCHE':
      return (
        horas[0] === o.de && horas[1] === o.ate && !sobras[0] && !sobras[1]
      );
    case 'ENCOSTA':
      return !buraco && (sobras[0] === 0 || sobras[1] === 0);
    case 'BURACO':
      return buraco;
    case 'LIVRE':
      return !buraco;
    case 'HORA_IGUAL':
      return o.de === p.min;
    case 'PERTO':
      return o.dias <= 1;
    case 'MUDA_TURNO':
      return turno(o.de) !== turno(p.min!);
    case 'HABITO': {
      const semana = new Date(`${o.dia}T00:00Z`).getUTCDay();
      const hora = Math.abs(o.de - (p.min ?? 9999)) <= 15;
      return /dia da semana/.test(m.texto)
        ? semana === p.diaSemanaHabitual
        : /Na hora/.test(m.texto)
          ? hora
          : hora && semana === p.diaSemanaHabitual;
    }
    default:
      return false;
  }
}
