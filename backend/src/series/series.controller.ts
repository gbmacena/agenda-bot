import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { ListarSeriesDto, NovaSerieDto, SimularSerieDto } from './series.dto';
import { SerieSaida, SimulacaoDaSerieSaida } from './series.saida';
import { SeriesService } from './series.service';

@ApiTags('series')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller('series')
@UseGuards(JwtAuthGuard)
export class SeriesController {
  constructor(private series: SeriesService) {}

  @Get()
  @Rota('Os clientes fixos que ainda têm data pela frente', [SerieSaida])
  listar(@Dono() dono: string, @Query() { clienteId }: ListarSeriesDto) {
    return this.series.listar(dono, clienteId);
  }

  @Post('simulacao')
  @HttpCode(200)
  @Rota('Como fica cada data dos próximos 90 dias', SimulacaoDaSerieSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Cliente ou serviço não existe')
  @Recusa(409, 'Não dá para repetir', 'PASSADO', 'ARQUIVADO')
  simular(@Dono() dono: string, @Body() dto: SimularSerieDto) {
    return this.series.simular(dono, dto);
  }

  @Post()
  @Rota(
    'Repete o horário. Data com problema não impede: vira aviso',
    SerieSaida,
    { status: 201 },
  )
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Cliente ou serviço não existe')
  @Recusa(
    409,
    'Não dá para repetir',
    'PASSADO',
    'ARQUIVADO',
    'FORA_DO_EXPEDIENTE',
    'SEM_DATAS',
    'OCUPADO',
  )
  criar(@Dono() dono: string, @Body() dto: NovaSerieDto) {
    return this.series.criar(dono, dto);
  }

  @Post('geracao')
  @HttpCode(200)
  @Rota('Completa as datas até 90 dias. Devolve quem tem data a resolver', [
    SerieSaida,
  ])
  completar(@Dono() dono: string) {
    return this.series.completar(dono);
  }

  @Put('pulos/:id/resolvido')
  @Rota('Tira o aviso de uma data. Repetir não muda nada', SerieSaida)
  @Recusa(404, 'Não existe')
  resolver(@Dono() dono: string, @Param('id') id: string) {
    return this.series.resolverPulo(dono, id);
  }
}
