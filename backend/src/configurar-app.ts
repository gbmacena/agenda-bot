import {
  BadRequestException,
  ValidationPipe,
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
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: (erros) => new BadRequestException(porCampo(erros)),
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
}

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
