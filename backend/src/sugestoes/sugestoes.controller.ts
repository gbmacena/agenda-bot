import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { AdiantamentosDto, SugestoesDto } from './sugestoes.dto';
import { AdiantamentosSaida, SugestoesSaida } from './sugestoes.saida';
import { SugestoesService } from './sugestoes.service';

@ApiTags('sugestoes')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller()
@UseGuards(JwtAuthGuard)
export class SugestoesController {
  constructor(private sugestoes: SugestoesService) {}

  @Get('sugestoes')
  @Rota('Os três melhores horários para um cliente', SugestoesSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Cliente ou serviço não existe')
  aoMarcar(@Dono() dono: string, @Query() dto: SugestoesDto) {
    return this.sugestoes.aoMarcar(dono, dto);
  }

  @Get('adiantamentos')
  @Rota('Quem poderia adiantar para uma vaga que abriu', AdiantamentosSaida)
  @Recusa(400, 'Dado inválido')
  aoDesmarcar(@Dono() dono: string, @Query() dto: AdiantamentosDto) {
    return this.sugestoes.aoDesmarcar(dono, dto);
  }
}
