/** O fuso é um só para todas as contas. */
export const FUSO = 'America/Sao_Paulo';

export const DIA_MIN = 24 * 60;

/** Dia do calendário, como "2027-01-14". */
export type Dia = string;

const partes = new Intl.DateTimeFormat('sv-SE', {
  timeZone: FUSO,
  dateStyle: 'short',
  timeStyle: 'short',
});

/** Dia e hora no relógio de quem usa a agenda, como "2026-12-30" e "14:30". */
export function noBrasil(instante: Date) {
  const [dia, hora] = partes.format(instante).split(' ');
  return { dia, hora, min: emMinutos(hora) };
}

/** O contrário: o instante em que o relógio do Brasil marca este dia e minuto. */
export function instante(dia: Dia, min: number) {
  const comoUTC = Date.parse(`${dia}T00:00:00Z`) + min * 60_000;
  // O quanto o Brasil está atrás do UTC pode mudar entre um palpite e outro
  let palpite = comoUTC;
  for (let i = 0; i < 2; i++) {
    const visto = noBrasil(new Date(palpite));
    const vistoUTC = Date.parse(`${visto.dia}T${visto.hora}:00Z`);
    palpite += comoUTC - vistoUTC;
  }
  return new Date(palpite);
}

export const emMinutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

export const emHora = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/**
 * Um dia de calendário gravado como meia-noite UTC.
 * Assim o dia é o mesmo em qualquer fuso de servidor.
 */
export const meiaNoiteUTC = (dia: Dia) => new Date(`${dia}T00:00:00.000Z`);

export const somarDias = (dia: Dia, dias: number): Dia =>
  new Date(meiaNoiteUTC(dia).getTime() + dias * 86_400_000)
    .toISOString()
    .slice(0, 10);

export const diasEntre = (de: Dia, ate: Dia) =>
  Math.round(
    (meiaNoiteUTC(ate).getTime() - meiaNoiteUTC(de).getTime()) / 86_400_000,
  );

/** 0 domingo a 6 sábado. */
export const diaDaSemana = (dia: Dia) => meiaNoiteUTC(dia).getUTCDay();

/** De "30/12/2026" para "2026-12-30". */
export const diaISO = (data: string) => data.split('/').reverse().join('-');

export const agoraNoBrasil = () => noBrasil(new Date());

export function jaPassou(dia: Dia, hora: string) {
  const agora = agoraNoBrasil();
  return dia < agora.dia || (dia === agora.dia && hora <= agora.hora);
}
