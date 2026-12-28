import { ConflictException } from '@nestjs/common';

/** 409 com um motivo que o site reconhece e, às vezes, dados para sair dele. */
export class Conflito extends ConflictException {
  constructor(
    readonly motivo: string,
    message: string,
    readonly dados?: Record<string, unknown>,
  ) {
    super({ message, motivo, dados });
  }
}

export const ocupado = (dados?: Record<string, unknown>) =>
  new Conflito('OCUPADO', 'Esse horário acabou de ser ocupado.', dados);
