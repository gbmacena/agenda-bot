import './carregar-env';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { lerAmbiente } from './ambiente';
import { AppModule } from './app.module';
import { configurarApp } from './configurar-app';

async function bootstrap() {
  const ambiente = lerAmbiente(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configurarApp(app, ambiente);

  const config = new DocumentBuilder()
    .setTitle('Cabe Aí')
    .setDescription(
      'Agenda que resolve o horário: cadastros, horários e sugestões.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Token devolvido por POST /auth/login',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config));

  await app.listen(ambiente.porta);
}
void bootstrap();
