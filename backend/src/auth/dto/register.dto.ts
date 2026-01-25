import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'John Doe', description: 'User name' })
  @IsString({ message: 'Nome deve ser uma string' })
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  @MaxLength(100, { message: 'Nome deve ter no máximo 100 caracteres' })
  name!: string;

  @ApiProperty({ example: 'john@example.com', description: 'User email' })
  @IsEmail({}, { message: 'Email deve ser um endereço de email válido' })
  @IsNotEmpty({ message: 'Email é obrigatório' })
  email!: string;

  @ApiProperty({
    example: '558388568926',
    description:
      'WhatsApp number (only digits, no formatting) - 11 or 12 digits for Brazil',
  })
  @IsString({ message: 'Número do WhatsApp deve ser uma string' })
  @IsNotEmpty({ message: 'Número do WhatsApp é obrigatório' })
  @Matches(/^\d+$/, {
    message: 'Número do WhatsApp deve conter apenas dígitos',
  })
  @MinLength(12, {
    message: 'Número do WhatsApp deve ter 12 ou 13 dígitos',
  })
  @MaxLength(13, {
    message: 'Número do WhatsApp deve ter 12 ou 13 dígitos',
  })
  @Matches(/^55/, {
    message: 'Número do WhatsApp deve começar com 55 (Brasil)',
  })
  whatsappNumber!: string;

  @ApiProperty({ example: 'password123', description: 'User password' })
  @IsString({ message: 'Senha deve ser uma string' })
  @IsNotEmpty({ message: 'Senha é obrigatória' })
  @MinLength(6, { message: 'Senha deve ter pelo menos 6 caracteres' })
  @MaxLength(100, { message: 'Senha deve ter no máximo 100 caracteres' })
  password!: string;
}
