import {
  IsBoolean,
  IsDivisibleBy,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { applyDecorators } from '@nestjs/common';
import { PodeFaltar, Texto } from '../common/validacao';

/** De 5 minutos a 10 horas, de 5 em 5. */
export const Duracao = () =>
  applyDecorators(
    IsDivisibleBy(5, { message: 'Duração: use múltiplos de 5 minutos.' }),
    Max(600, { message: 'Duração: no máximo 10 horas.' }),
    Min(5, { message: 'Duração: pelo menos 5 minutos.' }),
    IsInt({ message: 'Duração: escreva os minutos.' }),
  );

const Preco = () =>
  applyDecorators(
    Max(100_000_000, { message: 'Preço: valor alto demais.' }),
    Min(0, { message: 'Preço: não pode ser negativo.' }),
    IsInt({ message: 'Preço: escreva o valor em centavos.' }),
  );

export class NovoServicoDto {
  /** @example "Retorno" */
  @Texto('Nome', 2, 100)
  nome!: string;

  /** @example 45 */
  @Duracao()
  duracaoMin!: number;

  /**
   * Nulo é "sem preço", diferente de zero
   * @example 9000
   */
  @IsOptional()
  @Preco()
  precoCentavos?: number | null;
}

export class MudarServicoDto {
  @PodeFaltar()
  @Texto('Nome', 2, 100)
  nome?: string;

  @PodeFaltar()
  @Duracao()
  duracaoMin?: number;

  @IsOptional()
  @Preco()
  precoCentavos?: number | null;

  @PodeFaltar()
  @IsBoolean({ message: 'Arquivado: use true ou false.' })
  arquivado?: boolean;
}
