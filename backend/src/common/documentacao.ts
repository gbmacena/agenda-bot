import { applyDecorators, type Type } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';

/** O que a rota faz e o que devolve, já dentro do envelope da API. */
export function Rota(
  summary: string,
  saida: Type | [Type],
  { status = 200 }: { status?: number } = {},
) {
  const tipo = Array.isArray(saida) ? saida[0] : saida;
  const ref = { $ref: getSchemaPath(tipo) };
  return applyDecorators(
    ApiOperation({ summary }),
    ApiExtraModels(tipo),
    ApiResponse({
      status,
      description: 'Deu certo',
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: Array.isArray(saida) ? { type: 'array', items: ref } : ref,
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    }),
  );
}

/** Um erro possível da rota. No 409, os motivos que ela pode devolver. */
export const Recusa = (
  status: number,
  description: string,
  ...motivos: string[]
) =>
  ApiResponse({
    status,
    description,
    schema: {
      type: 'object',
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'number', example: status },
            message: { type: 'string' },
            ...(motivos.length && {
              motivo: { type: 'string', enum: motivos },
              dados: { type: 'object', nullable: true },
            }),
            ...(status === 400 && {
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string' },
                    errors: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            }),
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  });
