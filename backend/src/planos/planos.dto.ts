import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsObject,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  EhDia,
  EhHora,
  EhHoraFinal,
  PodeFaltar,
  Texto,
} from '../common/validacao';

export class LugarDto {
  /** @example "2027-01-15" */
  @EhDia()
  dia!: string;

  /** @example "14:00" */
  @EhHora()
  hora!: string;
}

export class ItemDto {
  @IsString({ message: 'Horário inválido.' })
  horarioId!: string;

  /** Nulo é "resolver à mão" */
  @ValidateIf((_, valor) => valor !== null)
  @IsObject({ message: 'Diga o novo dia e hora, ou nulo.' })
  @ValidateNested()
  @Type(() => LugarDto)
  para!: LugarDto | null;
}

/** Um dia inteiro ou, com "de" e "ate", um pedaço dele. */
export class PeriodoFechadoDto {
  /** @example "2027-01-14" */
  @EhDia()
  dia!: string;

  /** @example "14:00" */
  @PodeFaltar()
  @EhHora()
  de?: string;

  /** @example "18:00" */
  @PodeFaltar()
  @EhHoraFinal()
  ate?: string;
}

export class SimularDto extends PeriodoFechadoDto {
  /** O que o profissional já escolheu. O resto se arruma em volta */
  @PodeFaltar()
  @IsArray({ message: 'Lista inválida.' })
  @ArrayMaxSize(60, { message: 'No máximo 60 pessoas.' })
  @ArrayUnique((i: ItemDto) => i.horarioId, { message: 'Horário repetido.' })
  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  fixados?: ItemDto[];
}

export class BloquearDto extends PeriodoFechadoDto {
  /** Só o dono vê */
  @PodeFaltar()
  @Texto('Motivo', 0, 100)
  motivo?: string;
}

export class NovoPlanoDto extends BloquearDto {
  /** Todos os horários do período, cada um com o novo lugar */
  @IsArray({ message: 'Diga para onde vai cada horário.' })
  @ArrayNotEmpty({ message: 'Diga para onde vai cada horário.' })
  @ArrayMaxSize(60, { message: 'No máximo 60 pessoas.' })
  @ArrayUnique((i: ItemDto) => i.horarioId, { message: 'Horário repetido.' })
  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  itens!: ItemDto[];
}

export class ListarPlanosDto {
  /** Só os que ainda têm alguém sem solução */
  @PodeFaltar()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'Use true ou false.' })
  abertos?: boolean;
}
