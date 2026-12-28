import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { Conflito } from '../conflito';

interface ErrorResponse {
  code: number;
  message?: string;
  motivo?: string;
  dados?: unknown;
  details?: unknown[];
}

const SEM_ROTA: Record<number, string> = {
  400: 'Não deu para ler o pedido.',
  404: 'Esse endereço não existe.',
  413: 'O pedido é grande demais.',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      if (
        typeof response === 'object' &&
        response !== null &&
        'message' in response
      ) {
        message = (response as { message: unknown }).message;
      } else {
        message = exception.message;
      }
    }

    // Antes de chegar a uma rota, quem recusa é o Express, e em inglês
    const { route } = ctx.getRequest<{ route?: unknown }>();
    if (!route) {
      // O erro de tamanho não é uma HttpException, mas diz o próprio código
      const dito = (exception as { status?: unknown } | null)?.status;
      if (typeof dito === 'number' && dito in SEM_ROTA) status = dito;
      message = SEM_ROTA[status] ?? message;
    }

    // O detalhe fica no log. Quem chamou recebe só a mensagem genérica.
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const id = response.getHeader?.('x-request-id') ?? '(sem número)';
      this.logger.error(`${String(id)} ${paraRegistro(exception)}`);
    }

    if (typeof message === 'string') {
      if (message === 'Unauthorized') {
        message = 'Não autorizado';
      } else if (message === 'Bad Request') {
        message = 'Requisição inválida';
      } else if (message === 'Forbidden resource') {
        message = 'Recurso proibido';
      } else if (message === 'Internal server error') {
        message = 'Erro interno do servidor';
      }
    }

    const errorObj: ErrorResponse = {
      code: status,
    };

    if (Array.isArray(message)) {
      errorObj.message = 'Erros de validação';
      errorObj.details = message;
    } else {
      errorObj.message = message as string;
    }

    if (exception instanceof Conflito) {
      errorObj.motivo = exception.motivo;
      errorObj.dados = exception.dados;
    }

    const responseBody = {
      error: errorObj,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(responseBody);
  }
}

/**
 * O erro do Prisma traz na mensagem os dados da consulta, com nome e telefone.
 * Para o registro vai só a última linha, que diz o que houve, e o caminho.
 */
function paraRegistro(erro: unknown) {
  if (!(erro instanceof Error)) return String(erro);
  if (!erro.name.startsWith('PrismaClient')) return erro.stack;
  const oQueHouve =
    erro.name === 'PrismaClientUnknownRequestError'
      ? ''
      : `: ${erro.message.trim().split('\n').pop()}`;
  const caminho = (erro.stack ?? '')
    .split('\n')
    .filter((l) => /^ +at /.test(l));
  return [erro.name + oQueHouve, ...caminho].join('\n');
}
