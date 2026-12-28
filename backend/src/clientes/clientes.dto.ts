import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { PodeFaltar, Telefone, Texto } from '../common/validacao';

export class NovoClienteDto {
  /** @example "Paula Andrade" */
  @Texto('Nome', 2, 100)
  nome!: string;

  /**
   * Só dígitos, com 55 e DDD
   * @example "5583988120417"
   */
  @IsOptional()
  @Telefone()
  telefone?: string | null;
}

export class MudarClienteDto {
  @PodeFaltar()
  @Texto('Nome', 2, 100)
  nome?: string;

  @IsOptional()
  @Telefone()
  telefone?: string | null;

  @PodeFaltar()
  @IsBoolean({ message: 'Arquivado: use true ou false.' })
  arquivado?: boolean;
}

export class ListarClientesDto {
  /** Parte do nome */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  busca?: string;

  /** Mostra os arquivados no lugar dos ativos */
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  arquivados?: boolean;
}

export class JuntarClientesDto {
  /** O cadastro que deixa de existir */
  @IsString({ message: 'Diga com qual cadastro juntar.' })
  outroId!: string;
}
