import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import {
  CancelarDto,
  MarcarDto,
  MudarHorarioDto,
  PeriodoDto,
} from './horarios.dto';
import { HorarioAbertoSaida, HorarioSaida } from './horarios.saida';
import { HorariosService } from './horarios.service';

const LUGAR = [
  'OCUPADO',
  'PASSADO',
  'FORA_DO_EXPEDIENTE',
  'BLOQUEADO',
  'FERIADO',
  'LUGAR_DE_FIXO',
];

@ApiTags('horarios')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller('horarios')
@UseGuards(JwtAuthGuard)
export class HorariosController {
  constructor(private horarios: HorariosService) {}

  @Get()
  @Rota('Os horários de um período, inclusive os desmarcados', [HorarioSaida])
  @Recusa(400, 'Período inválido ou maior que 92 dias')
  listar(@Dono() dono: string, @Query() periodo: PeriodoDto) {
    return this.horarios.listar(dono, periodo);
  }

  @Get(':id')
  @Rota('Abre um horário, com o histórico de mudanças', HorarioAbertoSaida)
  @Recusa(404, 'Não existe')
  abrir(@Dono() dono: string, @Param('id') id: string) {
    return this.horarios.abrir(dono, id);
  }

  @Post()
  @Rota('Marca um horário', HorarioSaida, { status: 201 })
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Cliente ou serviço não existe')
  @Recusa(409, 'Não dá para marcar ali', ...LUGAR, 'ARQUIVADO')
  marcar(@Dono() dono: string, @Body() dto: MarcarDto) {
    return this.horarios.marcar(dono, dto);
  }

  @Patch(':id')
  @Rota('Muda o dia, a hora, a duração ou o serviço', HorarioSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Não dá para mudar', ...LUGAR, 'JA_PASSOU', 'CANCELADO')
  mudar(
    @Dono() dono: string,
    @Param('id') id: string,
    @Body() dto: MudarHorarioDto,
  ) {
    return this.horarios.mudar(dono, id, dto);
  }

  @Post(':id/cancelamento')
  @HttpCode(200)
  @Rota('Desmarca, dizendo quem desmarcou', HorarioSaida)
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Não dá para desmarcar', 'JA_PASSOU', 'JA_CANCELADO')
  cancelar(
    @Dono() dono: string,
    @Param('id') id: string,
    @Body() { quem }: CancelarDto,
  ) {
    return this.horarios.cancelar(dono, id, quem);
  }

  @Put(':id/falta')
  @Rota('Marca que o cliente faltou. Repetir não muda nada', HorarioSaida)
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Não dá para marcar falta', 'AINDA_NAO_COMECOU', 'CANCELADO')
  faltou(@Dono() dono: string, @Param('id') id: string) {
    return this.horarios.faltou(dono, id);
  }

  @Delete(':id/falta')
  @Rota('Desfaz a falta', HorarioSaida)
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Outro horário entrou no lugar', 'OCUPADO')
  desfazerFalta(@Dono() dono: string, @Param('id') id: string) {
    return this.horarios.desfazerFalta(dono, id);
  }
}
