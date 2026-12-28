import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import {
  JuntarClientesDto,
  ListarClientesDto,
  MudarClienteDto,
  NovoClienteDto,
} from './clientes.dto';
import {
  ClienteAbertoSaida,
  ClienteDaListaSaida,
  ClienteSaida,
  JuncaoSaida,
} from './clientes.saida';
import { ClientesService } from './clientes.service';

@ApiTags('clientes')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller('clientes')
@UseGuards(JwtAuthGuard)
export class ClientesController {
  constructor(private clientes: ClientesService) {}

  @Get()
  @Rota('Lista os clientes, com a última visita e o próximo horário', [
    ClienteDaListaSaida,
  ])
  listar(@Dono() dono: string, @Query() filtro: ListarClientesDto) {
    return this.clientes.listar(dono, filtro);
  }

  @Post()
  @Rota('Cadastra um cliente', ClienteSaida, { status: 201 })
  @Recusa(400, 'Dado inválido')
  criar(@Dono() dono: string, @Body() dto: NovoClienteDto) {
    return this.clientes.criar(dono, dto);
  }

  @Get(':id')
  @Rota('Abre um cliente, com os horários dele', ClienteAbertoSaida)
  @Recusa(404, 'Não existe')
  abrir(@Dono() dono: string, @Param('id') id: string) {
    return this.clientes.abrir(dono, id);
  }

  @Patch(':id')
  @Rota('Muda ou arquiva um cliente', ClienteSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(404, 'Não existe')
  @Recusa(409, 'Não dá para arquivar', 'TEM_HORARIO_FUTURO')
  mudar(
    @Dono() dono: string,
    @Param('id') id: string,
    @Body() dto: MudarClienteDto,
  ) {
    return this.clientes.mudar(dono, id, dto);
  }

  @Post(':id/juncao')
  @HttpCode(200)
  @Rota('Junta outro cadastro da mesma pessoa a este', JuncaoSaida)
  @Recusa(400, 'Os dois são o mesmo')
  @Recusa(404, 'Um dos dois não existe')
  juntar(
    @Dono() dono: string,
    @Param('id') id: string,
    @Body() { outroId }: JuntarClientesDto,
  ) {
    return this.clientes.juntar(dono, id, outroId);
  }
}
