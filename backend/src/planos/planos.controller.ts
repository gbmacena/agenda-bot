import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { PeriodoDto } from '../horarios/horarios.dto';
import { OpcaoSaida } from '../sugestoes/sugestoes.saida';
import {
  BloquearDto,
  ListarPlanosDto,
  LugarDto,
  NovoPlanoDto,
  SimularDto,
} from './planos.dto';
import { BloqueioSaida, PlanoSaida, SimulacaoSaida } from './planos.saida';
import { PlanosService } from './planos.service';

@ApiTags('planos')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller()
@UseGuards(JwtAuthGuard)
export class PlanosController {
  constructor(private planos: PlanosService) {}

  @Post('planos/simulacao')
  @HttpCode(200)
  @Rota('Para onde iria cada pessoa do período. Não grava', SimulacaoSaida)
  @Recusa(400, 'Período inválido ou com mais de 60 pessoas')
  simular(@Dono() dono: string, @Body() dto: SimularDto) {
    return this.planos.simular(dono, dto);
  }

  @Post('planos')
  @Rota('Bloqueia o período e reserva as vagas', PlanoSaida, { status: 201 })
  @Recusa(400, 'Dado inválido')
  @Recusa(409, 'A agenda mudou. Vem com a simulação refeita', 'PLANO_MUDOU')
  criar(@Dono() dono: string, @Body() dto: NovoPlanoDto) {
    return this.planos.criar(dono, dto);
  }

  @Get('planos')
  @Rota('Os 20 planos mais recentes', [PlanoSaida])
  listar(@Dono() dono: string, @Query() { abertos }: ListarPlanosDto) {
    return this.planos.listar(dono, abertos);
  }

  @Get('planos/:id')
  @Rota('Como está cada pessoa, com a mensagem pronta', PlanoSaida)
  @Recusa(404, 'Não existe')
  abrir(@Dono() dono: string, @Param('id') id: string) {
    return this.planos.abrir(dono, id);
  }

  @Post('propostas/:id/mensagem')
  @HttpCode(200)
  @Rota('Marca que a mensagem foi aberta', PlanoSaida)
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Não há vaga reservada', 'SEM_LINK')
  abriuMensagem(@Dono() dono: string, @Param('id') id: string) {
    return this.planos.abriuMensagem(dono, id);
  }

  @Get('propostas/:id/opcoes')
  @Rota('Outros lugares para esta pessoa', [OpcaoSaida])
  @Recusa(404, 'Não existe')
  opcoes(@Dono() dono: string, @Param('id') id: string) {
    return this.planos.opcoes(dono, id);
  }

  @Post('propostas/:id/reserva')
  @HttpCode(200)
  @Rota('Reserva outro lugar e troca o link', PlanoSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Não dá para reservar', 'OCUPADO', 'RESOLVIDA', 'PASSADO')
  reservar(
    @Dono() dono: string,
    @Param('id') id: string,
    @Body() dto: LugarDto,
  ) {
    return this.planos.reservarDeNovo(dono, id, dto);
  }

  @Get('bloqueios')
  @Rota('Os bloqueios de um período', [BloqueioSaida])
  bloqueios(@Dono() dono: string, @Query() dto: PeriodoDto) {
    return this.planos.bloqueios(dono, dto);
  }

  @Post('bloqueios')
  @Rota('Bloqueia um período sem ninguém', BloqueioSaida, { status: 201 })
  @Recusa(400, 'Dado inválido')
  @Recusa(409, 'Há gente marcada: use o plano', 'TEM_HORARIOS')
  bloquear(@Dono() dono: string, @Body() dto: BloquearDto) {
    return this.planos.bloquear(dono, dto);
  }

  @Delete('bloqueios/:id')
  @Rota('Desfaz um bloqueio', BloqueioSaida)
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Ainda há gente sem novo horário', 'PLANO_ABERTO')
  desbloquear(@Dono() dono: string, @Param('id') id: string) {
    return this.planos.desbloquear(dono, id);
  }
}
