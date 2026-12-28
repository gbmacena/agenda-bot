import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { MudarServicoDto, NovoServicoDto } from './servicos.dto';
import { ServicoSaida } from './servicos.saida';
import { ServicosService } from './servicos.service';

@ApiTags('servicos')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller('servicos')
@UseGuards(JwtAuthGuard)
export class ServicosController {
  constructor(private servicos: ServicosService) {}

  @Get()
  @Rota('Lista os serviços, inclusive os arquivados', [ServicoSaida])
  listar(@Dono() dono: string) {
    return this.servicos.listar(dono);
  }

  @Post()
  @Rota('Cadastra um serviço', ServicoSaida, { status: 201 })
  @Recusa(400, 'Dado inválido')
  criar(@Dono() dono: string, @Body() dto: NovoServicoDto) {
    return this.servicos.criar(dono, dto);
  }

  @Patch(':id')
  @Rota(
    'Muda ou arquiva um serviço. O que já foi marcado não muda',
    ServicoSaida,
  )
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Não existe')
  mudar(
    @Dono() dono: string,
    @Param('id') id: string,
    @Body() dto: MudarServicoDto,
  ) {
    return this.servicos.mudar(dono, id, dto);
  }
}
