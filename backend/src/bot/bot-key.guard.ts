import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import type { Request } from 'express';

const resumo = (texto: string) => createHash('sha256').update(texto).digest();

/** Só o nosso bot fala com a API: os dois lados conhecem a mesma BOT_API_KEY. */
@Injectable()
export class BotKeyGuard implements CanActivate, OnModuleInit {
  private readonly logger = new Logger(BotKeyGuard.name);

  onModuleInit() {
    if (!process.env.BOT_API_KEY) {
      this.logger.warn(
        'BOT_API_KEY não configurada: a API vai recusar todas as mensagens do bot.',
      );
    }
  }

  canActivate(context: ExecutionContext): boolean {
    const esperada = process.env.BOT_API_KEY;
    const recebida = context
      .switchToHttp()
      .getRequest<Request>()
      .header('x-bot-key');

    // O resumo deixa as duas com o mesmo tamanho, que o timingSafeEqual exige
    if (
      !esperada ||
      !recebida ||
      !timingSafeEqual(resumo(recebida), resumo(esperada))
    ) {
      throw new UnauthorizedException('Chave do bot inválida');
    }
    return true;
  }
}
