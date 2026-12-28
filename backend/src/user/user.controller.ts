import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { Recusa, Rota } from '../common/documentacao';
import { Dono } from '../common/dono.decorator';
import { MudarPerfilDto } from './user.dto';
import { PerfilSaida } from './user.saida';
import { UserService } from './user.service';

@ApiTags('user')
@ApiBearerAuth('JWT-auth')
@Recusa(401, 'Sem sessão')
@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private userService: UserService) {}

  @Get('profile')
  @Rota('Os dados da conta', PerfilSaida)
  getProfile(@Dono() dono: string) {
    return this.userService.getProfile(dono);
  }

  @Patch('profile')
  @Rota('Muda nome, WhatsApp ou se atende em feriado', PerfilSaida)
  @Recusa(400, 'Dado inválido')
  @Recusa(409, 'Número já usado em outra conta')
  mudar(@Dono() dono: string, @Body() dto: MudarPerfilDto) {
    return this.userService.mudar(dono, dto);
  }
}
