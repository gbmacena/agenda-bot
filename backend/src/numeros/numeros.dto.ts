import { Matches } from 'class-validator';

export class MesDto {
  /** @example "2027-01" */
  @Matches(/^20\d\d-(0[1-9]|1[0-2])$/, {
    message: 'Escreva o mês como 2027-01.',
  })
  mes!: string;
}
