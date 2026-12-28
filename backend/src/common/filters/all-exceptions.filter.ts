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

    // O detalhe fica no log. Quem chamou recebe só a mensagem genérica.
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        exception instanceof Error ? exception.stack : exception,
      );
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
