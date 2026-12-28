import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateBy,
  ValidateIf,
} from 'class-validator';
import { meiaNoiteUTC } from './datas';

/** Pode faltar, mas não pode ser nulo. Para o que aceita nulo, use IsOptional. */
export const PodeFaltar = () => ValidateIf((_, valor) => valor !== undefined);

/** Texto de uma linha: tira espaço das pontas e repetido. */
export const Texto = (rotulo: string, minimo: number, maximo: number) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
    ),
    MaxLength(maximo, { message: `${rotulo}: no máximo ${maximo} letras.` }),
    MinLength(minimo, { message: `${rotulo}: pelo menos ${minimo} letras.` }),
    IsString({ message: `${rotulo}: escreva um texto.` }),
  );

/** Só dígitos, com 55. Vazio vira nulo. */
export const Telefone = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.replace(/\D/g, '') || null : value,
    ),
    Matches(/^55\d{10,11}$/, {
      message: 'Confira o número: são 55, o DDD e mais 8 ou 9 dígitos.',
    }),
  );

const diaExiste = (valor: unknown) => {
  if (typeof valor !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(valor))
    return false;
  const data = meiaNoiteUTC(valor);
  return !isNaN(data.getTime()) && data.toISOString().startsWith(valor);
};

export const EhDia = () =>
  ValidateBy(
    { name: 'ehDia', validator: { validate: diaExiste } },
    { message: 'Escreva um dia que existe, como 2027-01-14.' },
  );

export const EhHora = () =>
  Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'Escreva a hora como 14:00.',
  });

/** Fim de período: aceita 24:00, a meia-noite que fecha o dia. */
export const EhHoraFinal = () =>
  Matches(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/, {
    message: 'Escreva a hora como 18:00.',
  });
