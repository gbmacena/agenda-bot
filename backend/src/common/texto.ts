import { diaDaSemana, type Dia } from './datas';

const SEMANA = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
];

/** "quinta, 14/01", como se escreve em uma mensagem. */
export const diaFalado = (dia: Dia) =>
  `${SEMANA[diaDaSemana(dia)]}, ${dia.slice(8)}/${dia.slice(5, 7)}`;

/** "na quinta", "no sábado" */
export const noDia = (dia: Dia) =>
  `${[0, 6].includes(diaDaSemana(dia)) ? 'no' : 'na'} ${diaFalado(dia)}`;
