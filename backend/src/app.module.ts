import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { PlanosModule } from './planos/planos.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ClientesModule } from './clientes/clientes.module';
import { ServicosModule } from './servicos/servicos.module';
import { ExpedienteModule } from './expediente/expediente.module';
import { HorariosModule } from './horarios/horarios.module';
import { SaudeController } from './saude/saude.controller';
import { SugestoesModule } from './sugestoes/sugestoes.module';
import { UserModule } from './user/user.module';
import { BotModule } from './bot/bot.module';

@Module({
  imports: [
    // Vale só onde há ThrottlerGuard: login e cadastro
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 10 }],
      errorMessage: 'Muitas tentativas. Espere um minuto e tente de novo.',
    }),
    PrismaModule,
    AuthModule,
    SugestoesModule,
    PlanosModule,
    UserModule,
    ClientesModule,
    ServicosModule,
    ExpedienteModule,
    HorariosModule,
    BotModule,
  ],
  controllers: [SaudeController],
})
export class AppModule {}
