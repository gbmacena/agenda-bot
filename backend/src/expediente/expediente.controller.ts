import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { MudarExpedienteDto } from './expediente.dto';
import { ExpedienteMudadoSaida, ExpedienteSaida } from './expediente.saida';
import { ExpedienteService } from './expediente.service';

@ApiTags('expediente')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller('expediente')
@UseGuards(JwtAuthGuard)
export class ExpedienteController {
  constructor(private expediente: ExpedienteService) {}

  @Get()
  @Rota('Os dias e as horas de atendimento', ExpedienteSaida)
  ver(@Dono() dono: string) {
    return this.expediente.ver(dono);
  }

  @Put()
  @Rota(
    'Troca o expediente de um dia em diante. O passado não muda',
    ExpedienteMudadoSaida,
  )
  @Recusa(400, 'Períodos cruzados, invertidos ou data no passado')
  mudar(@Dono() dono: string, @Body() dto: MudarExpedienteDto) {
    return this.expediente.mudar(dono, dto);
  }
}
