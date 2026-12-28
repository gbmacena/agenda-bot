import {
  BadRequestException,
  ValidationPipe,
  type INestApplication,
  type ValidationError,
} from '@nestjs/common';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

/** O que a API e os testes de ponta a ponta usam igual. */
export function configurarApp(app: INestApplication) {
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
