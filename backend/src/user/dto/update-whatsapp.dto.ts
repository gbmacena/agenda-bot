import { PickType } from '@nestjs/swagger';
import { RegisterDto } from '../../auth/dto/register.dto';

/** As mesmas regras de número do cadastro. */
export class UpdateWhatsappDto extends PickType(RegisterDto, [
  'whatsappNumber',
] as const) {}
