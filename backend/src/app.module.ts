import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ConvitesModule } from './convites/convites.module';
import { PlanosModule } from './planos/planos.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ClientesModule } from './clientes/clientes.module';
import { ServicosModule } from './servicos/servicos.module';
import { ExpedienteModule } from './expediente/expediente.module';
import { HorariosModule } from './horarios/horarios.module';
import { NumerosModule } from './numeros/numeros.module';
import { SeriesModule } from './series/series.module';
import { SaudeController } from './saude/saude.controller';
import { SugestoesModule } from './sugestoes/sugestoes.module';
import { UserModule } from './user/user.module';
import { BotModule } from './bot/bot.module';

@Module({
  imports: [
    // Vale só onde há ThrottlerGuard: login, cadastro e o link do cliente
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 10 }],
      errorMessage: 'Muitas tentativas. Espere um minuto e tente de novo.',
    }),
    PrismaModule,
    AuthModule,
    SugestoesModule,
    PlanosModule,
    ConvitesModule,
    UserModule,
    ClientesModule,
    ServicosModule,
    ExpedienteModule,
    HorariosModule,
    SeriesModule,
    NumerosModule,
    BotModule,
  ],
  controllers: [SaudeController],
})
export class AppModule {}
