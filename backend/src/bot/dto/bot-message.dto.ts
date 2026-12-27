import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BotMessageDto {
  @ApiProperty({ example: '5511999999999' })
  @IsString({ message: 'Número deve ser um texto' })
  phoneNumber!: string;

  @ApiProperty({ example: 'Oi' })
  @IsString({ message: 'Mensagem deve ser um texto' })
  message!: string;
}
