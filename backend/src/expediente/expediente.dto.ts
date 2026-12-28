import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { EhDia, EhHora, EhHoraFinal } from '../common/validacao';

export class FaixaDto {
  /** @example "08:00" */
  @EhHora()
  de!: string;

  /** @example "12:00" */
  @EhHoraFinal()
  ate!: string;
}

export class DiaDeTrabalhoDto {
  /**
   * 0 domingo a 6 sábado
   * @example 1
   */
  @Max(6, { message: 'Dia da semana: de 0, domingo, a 6, sábado.' })
  @Min(0, { message: 'Dia da semana: de 0, domingo, a 6, sábado.' })
  @IsInt({ message: 'Dia da semana: de 0, domingo, a 6, sábado.' })
  diaSemana!: number;

  @ArrayMaxSize(6, { message: 'Use no máximo 6 períodos por dia.' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FaixaDto)
  faixas!: FaixaDto[];
}

export class MudarExpedienteDto {
  /**
   * De que dia em diante vale. Hoje ou depois
   * @example "2027-01-18"
   */
  @EhDia()
  valeDesde!: string;

  /** Dia que não aparece é folga */
  @ArrayMaxSize(7)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiaDeTrabalhoDto)
  dias!: DiaDeTrabalhoDto[];
}
