import {
  Module,
  type MiddlewareConsumer,
  type NestModule,
} from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ConvitesController } from './convites.controller';
import { ConvitesService } from './convites.service';

/** O link é uma chave: nem navegador, nem proxy, nem buscador guarda a resposta. */
function semRastro(_: Request, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  next();
}

@Module({
  controllers: [ConvitesController],
  providers: [ConvitesService],
})
export class ConvitesModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(semRastro).forRoutes(ConvitesController);
  }
}
