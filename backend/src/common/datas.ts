/**
 * A data do atendimento é um dia de calendário, gravado como meia-noite UTC.
 * Assim o dia é o mesmo em qualquer fuso de servidor.
 */
export const meiaNoiteUTC = (dia: string) => new Date(`${dia}T00:00:00.000Z`);

/** De "30/12/2026" para "2026-12-30". */
export const diaISO = (data: string) => data.split('/').reverse().join('-');

/** Dia e hora no relógio de quem usa a agenda, como "2026-12-30" e "14:30". */
export function agoraNoBrasil() {
  const [dia, hora] = new Date()
    .toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' })
    .split(' ');
  return { dia, hora: hora.slice(0, 5) };
}

export function jaPassou(dia: string, hora: string) {
  const agora = agoraNoBrasil();
  return dia < agora.dia || (dia === agora.dia && hora <= agora.hora);
}
