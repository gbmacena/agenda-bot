import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const responder = (erro: unknown) => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;
    new AllExceptionsFilter().catch(erro, host);
    return { status, json };
  };
  let log: jest.SpyInstance;

  beforeEach(() => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });
  afterEach(() => {
    log.mockRestore();
  });

  it('esconde o detalhe do erro interno e registra no log', () => {
    const { status, json } = responder(new Error('banco em 10.0.0.1 caiu'));

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: { code: 500, message: 'Erro interno do servidor' },
      }),
    );
    expect(log).toHaveBeenCalledWith(expect.stringContaining('10.0.0.1'));
  });

  it('mantém a mensagem dos erros de quem chamou', () => {
    const { json } = responder(new BadRequestException('Email já cadastrado'));

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: { code: 400, message: 'Email já cadastrado' },
      }),
    );
    expect(log).not.toHaveBeenCalled();
  });
});
