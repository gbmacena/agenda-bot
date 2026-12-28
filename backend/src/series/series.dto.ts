import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { applyDecorators } from '@nestjs/common';
import { Origem } from '@prisma/client';
import { Type } from 'class-transformer';
import { EhDia, EhHora, PodeFaltar } from '../common/validacao';
import { LugarDto } from '../planos/planos.dto';
import { Duracao } from '../servicos/servicos.dto';

const Semanas = () =>
  applyDecorators(
    Max(4, { message: 'Repetição: de 1 a 4 semanas.' }),
    Min(1, { message: 'Repetição: de 1 a 4 semanas.' }),
    IsInt({ message: 'Repetição: de 1 a 4 semanas.' }),
  );

const MesmoAssim = () =>
  applyDecorators(
    PodeFaltar(),
    IsBoolean({ message: 'Mesmo assim: use true ou false.' }),
  );

export class SimularSerieDto {
  @IsString({ message: 'Escolha o cliente.' })
  clienteId!: string;

  @IsString({ message: 'Escolha o serviço.' })
  servicoId!: string;

  /**
   * Define também o dia da semana
   * @example "2027-01-15"
   */
  @EhDia()
  primeiroDia!: string;

  /** @example "14:00" */
  @EhHora()
  hora!: string;

  /**
   * De 1 a 4
   * @example 2
   */
  @Semanas()
  intervaloSemanas!: number;

  /** Sem ela, vale a duração do serviço */
  @PodeFaltar()
  @Duracao()
  duracaoMin?: number;

  /** O último dia possível. Sem ele, repete sem fim */
  @PodeFaltar()
  @EhDia()
  ate?: string;
}

export class NovaSerieDto extends SimularSerieDto {
  /** Repete fora do expediente */
  @MesmoAssim()
  mesmoAssim?: boolean;

  /** Outra hora, no mesmo dia, para as datas ocupadas */
  @PodeFaltar()
  @ArrayMaxSize(14)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LugarDto)
  escolhas?: LugarDto[];
}

export class ListarSeriesDto {
  @PodeFaltar()
  @IsString()
  clienteId?: string;
}

export class MudarSerieDto {
  /** O horário que está sendo mudado. Ele e tudo o que vem depois dele mudam */
  @IsString({ message: 'Escolha o horário.' })
  horarioId!: string;

  /** O dia novo dele. As outras datas seguem deste */
  @PodeFaltar()
  @EhDia()
  dia?: string;

  @PodeFaltar()
  @EhHora()
  hora?: string;

  @PodeFaltar()
  @Semanas()
  intervaloSemanas?: number;

  @PodeFaltar()
  @IsString({ message: 'Escolha o serviço.' })
  servicoId?: string;

  @PodeFaltar()
  @Duracao()
  duracaoMin?: number;

  @MesmoAssim()
  mesmoAssim?: boolean;
}

export class EncerrarSerieDto {
  /** O primeiro que deixa de acontecer. Sem ele, o próximo */
  @PodeFaltar()
  @IsString({ message: 'Escolha o horário.' })
  horarioId?: string;

  /** Quem desmarcou */
  @IsEnum(Origem, { message: 'Diga quem desmarcou: CLIENTE ou PROFISSIONAL.' })
  quem!: Origem;
}
