import { IsBoolean, IsOptional } from 'class-validator';
import { PodeFaltar, Telefone, Texto } from '../common/validacao';

export class MudarPerfilDto {
  /** @example "Marina Duarte" */
  @PodeFaltar()
  @Texto('Nome', 2, 100)
  name?: string;

  /**
   * Só dígitos, com 55 e DDD
   * @example "5583988120417"
   */
  @IsOptional()
  @Telefone()
  whatsappNumber?: string | null;

  /** Se falso, feriado nacional não recebe sugestão de horário */
  @PodeFaltar()
  @IsBoolean({ message: 'Atende em feriado: use true ou false.' })
  atendeFeriado?: boolean;
}
