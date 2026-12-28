import { IsBoolean, IsEnum, IsString } from 'class-validator';
import { Origem } from '@prisma/client';
import { EhDia, EhHora, PodeFaltar } from '../common/validacao';
import { Duracao } from '../servicos/servicos.dto';

export class PeriodoDto {
  /** @example "2027-01-11" */
  @EhDia()
  de!: string;

  /**
   * O último dia, incluído. No máximo 92 dias
   * @example "2027-01-17"
   */
  @EhDia()
  ate!: string;
}

class OndeDto {
  /** Marca fora do expediente, em bloqueio, em feriado ou no lugar de um fixo. Nunca em cima de outro */
  @PodeFaltar()
  @IsBoolean({ message: 'Mesmo assim: use true ou false.' })
  mesmoAssim?: boolean;

  /**
   * Sem ela, vale a duração do serviço
   * @example 45
   */
  @PodeFaltar()
  @Duracao()
  duracaoMin?: number;
}

export class MarcarDto extends OndeDto {
  @IsString({ message: 'Escolha o cliente.' })
  clienteId!: string;

  @IsString({ message: 'Escolha o serviço.' })
  servicoId!: string;

  /** @example "2027-01-15" */
  @EhDia()
  dia!: string;

  /** @example "14:00" */
  @EhHora()
  hora!: string;
}

export class MudarHorarioDto extends OndeDto {
  @PodeFaltar()
  @EhDia()
  dia?: string;

  @PodeFaltar()
  @EhHora()
  hora?: string;

  /** Trocar o serviço copia o preço novo. Trocar só a data mantém o preço */
  @PodeFaltar()
  @IsString({ message: 'Escolha o serviço.' })
  servicoId?: string;
}

export class CancelarDto {
  /** Quem desmarcou */
  @IsEnum(Origem, { message: 'Diga quem desmarcou: CLIENTE ou PROFISSIONAL.' })
  quem!: Origem;
}
