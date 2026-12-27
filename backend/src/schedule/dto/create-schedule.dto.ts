import { IsDateString, IsNotEmpty, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateScheduleDto {
  @ApiProperty({ example: '2026-01-25', description: 'Schedule date' })
  @IsDateString(
    { strict: true },
    { message: 'Data deve ser uma string de data válida' },
  )
  date!: string;

  @ApiProperty({ example: '10:00', description: 'Start time' })
  @IsString({ message: 'Horário de início deve ser uma string' })
  @IsNotEmpty({ message: 'Horário de início é obrigatório' })
  @Matches(HORA, { message: 'Horário de início deve estar no formato HH:MM' })
  startTime!: string;

  @ApiProperty({ example: '11:00', description: 'End time' })
  @IsString({ message: 'Horário de fim deve ser uma string' })
  @IsNotEmpty({ message: 'Horário de fim é obrigatório' })
  @Matches(HORA, { message: 'Horário de fim deve estar no formato HH:MM' })
  endTime!: string;

  @ApiProperty({ example: 'João Silva', description: 'Client name' })
  @IsString({ message: 'Nome do cliente deve ser uma string' })
  @IsNotEmpty({ message: 'Nome do cliente é obrigatório' })
  clientName!: string;

  @ApiProperty({
    example: 'Corte de cabelo',
    description: 'Service description',
  })
  @IsString({ message: 'Serviço deve ser uma string' })
  @IsNotEmpty({ message: 'Serviço é obrigatório' })
  service!: string;
}
