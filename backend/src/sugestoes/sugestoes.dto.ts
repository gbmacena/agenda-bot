import { Type } from 'class-transformer';
import { IsString } from 'class-validator';
import { EhDia, PodeFaltar } from '../common/validacao';
import { Duracao } from '../servicos/servicos.dto';

export class SugestoesDto {
  @IsString({ message: 'Escolha o cliente.' })
  clienteId!: string;

  @IsString({ message: 'Escolha o serviço.' })
  servicoId!: string;

  /**
   * Sem ele, a partir de hoje
   * @example "2027-01-15"
   */
  @PodeFaltar()
  @EhDia()
  aPartirDe?: string;

  /** Sem ela, vale a duração do serviço */
  @PodeFaltar()
  @Type(() => Number)
  @Duracao()
  duracaoMin?: number;
}
