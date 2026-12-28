import { Type } from 'class-transformer';
import { IsString } from 'class-validator';
import { EhDia, EhHora, EhHoraFinal, PodeFaltar } from '../common/validacao';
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

export class AdiantamentosDto {
  /** @example "2027-01-14" */
  @EhDia()
  dia!: string;

  /** @example "14:00" */
  @EhHora()
  de!: string;

  /** @example "15:00" */
  @EhHoraFinal()
  ate!: string;

  /** Quem acabou de desmarcar não entra na lista */
  @PodeFaltar()
  @IsString({ message: 'Cliente inválido.' })
  menosCliente?: string;
}
