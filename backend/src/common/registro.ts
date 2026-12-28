import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

const logger = new Logger('Acesso');

/**
 * Uma linha por pedido, com um número para achar o erro correspondente.
 * Grava o molde da rota, como /clientes/:id, e nunca o endereço: nele podem vir
 * o nome buscado e o link de um cliente.
 */
export function registrarAcesso(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const recebido = req.get('x-request-id');
  const id =
    recebido && /^[\w-]{8,64}$/.test(recebido) ? recebido : randomUUID();
  res.setHeader('x-request-id', id);

  const comeco = performance.now();
  res.on('finish', () => {
    const rota = (req.route as { path?: string } | undefined)?.path;
    const ms = Math.round(performance.now() - comeco);
    logger.log(
      `${id} ${req.method} ${rota ?? '(sem rota)'} ${res.statusCode} ${ms}ms`,
    );
  });
  next();
}
