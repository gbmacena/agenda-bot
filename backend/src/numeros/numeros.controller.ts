import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { MesDto } from './numeros.dto';
import { NumerosSaida, SumidosSaida } from './numeros.saida';
import { NumerosService } from './numeros.service';

@ApiTags('numeros')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller()
@UseGuards(JwtAuthGuard)
export class NumerosController {
  constructor(private numeros: NumerosService) {}

  @Get('numeros')
  @Rota('Ocupação, perdas, clientes e serviços de um mês', NumerosSaida)
  @Recusa(400, 'Mês inválido ou que ainda não começou')
  doMes(@Dono() dono: string, @Query() { mes }: MesDto) {
    return this.numeros.doMes(dono, mes);
  }

  @Get('numeros/sumidos')
  @Rota('Quem vinha com regularidade e parou', SumidosSaida)
  sumidos(@Dono() dono: string) {
    return this.numeros.sumidos(dono);
  }
}
