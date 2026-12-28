import {
  BadRequestException,
  ValidationPipe,
  type PipeTransform,
  type ValidationError,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Ambiente } from './ambiente';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { registrarAcesso } from './common/registro';

/** O que a API e os testes de ponta a ponta usam igual. */
export function configurarApp(
  app: NestExpressApplication,
  { sites, proxies }: Pick<Ambiente, 'sites' | 'proxies'>,
) {
  app.set('trust proxy', proxies);
  app.use(registrarAcesso);
  app.enableCors({
    origin: sites,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    exposedHeaders: ['x-request-id'],
  });
  app.useGlobalPipes(
    new SemNulo(),
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: (erros) => new BadRequestException(porCampo(erros)),
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
}

/** O PostgreSQL não grava o caractere nulo: sem isto, viraria um erro interno. */
class SemNulo implements PipeTransform {
  transform(valor: unknown) {
    if (temNulo(valor)) {
      throw new BadRequestException('O pedido tem um caractere que não vale.');
    }
    return valor;
  }
}
const temNulo = (valor: unknown): boolean =>
  typeof valor === 'string'
    ? valor.includes('\0')
    : typeof valor === 'object' &&
      valor !== null &&
      Object.values(valor).some(temNulo);

/** Campo dentro de lista sai com o caminho: "dias.0.faixas.1.ate". */
const porCampo = (
  erros: ValidationError[],
  antes = '',
): { field: string; errors: string[] }[] =>
  erros.flatMap((erro) => {
    const field = antes + erro.property;
    return [
      ...(erro.constraints
        ? [{ field, errors: Object.values(erro.constraints) }]
        : []),
      ...porCampo(erro.children ?? [], `${field}.`),
    ];
  });
