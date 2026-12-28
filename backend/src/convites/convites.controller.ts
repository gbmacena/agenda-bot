import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Recusa, Rota } from '../common/documentacao';
import { LugarDto } from '../planos/planos.dto';
import { ConviteSaida } from './convites.saida';
import { ConvitesService } from './convites.service';

const POR_MINUTO = 60_000;

/** O link que o cliente recebe. Sem login: quem tem o link responde. */
@ApiTags('convites')
@Recusa(404, 'O link não existe ou foi trocado')
@Recusa(429, 'Pedidos demais')
@Controller('convites')
@UseGuards(ThrottlerGuard)
export class ConvitesController {
  constructor(private convites: ConvitesService) {}

  @Get(':token')
  @Throttle({ default: { ttl: POR_MINUTO, limit: 30 } })
  @Rota('A vaga reservada e as outras. Nunca altera nada', ConviteSaida)
  abrir(@Param('token') token: string) {
    return this.convites.abrir(token);
  }

  @Post(':token/aceite')
  @HttpCode(200)
  @Throttle({ default: { ttl: POR_MINUTO, limit: 10 } })
  @Rota('Confirma a vaga reservada ou outra', ConviteSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(
    409,
    'Não dá para confirmar',
    'VAGA_OCUPADA',
    'VENCIDO',
    'JA_RESPONDIDO',
    'RESOLVIDO',
  )
  aceitar(@Param('token') token: string, @Body() dto: LugarDto) {
    return this.convites.aceitar(token, dto);
  }

  @Post(':token/recusa')
  @HttpCode(200)
  @Throttle({ default: { ttl: POR_MINUTO, limit: 10 } })
  @Rota('Nenhum horário serve', ConviteSaida)
  @Recusa(409, 'Não dá para recusar', 'VENCIDO', 'JA_RESPONDIDO', 'RESOLVIDO')
  recusar(@Param('token') token: string) {
    return this.convites.recusar(token);
  }
}
