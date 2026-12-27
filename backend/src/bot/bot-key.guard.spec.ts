import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { BotKeyGuard } from './bot-key.guard';

describe('BotKeyGuard', () => {
  const guard = new BotKeyGuard();
  const pedido = (chave?: string) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ header: () => chave }) }),
    }) as unknown as ExecutionContext;

  afterEach(() => {
    delete process.env.BOT_API_KEY;
  });

  it('aceita a chave certa', () => {
    process.env.BOT_API_KEY = 'certa';
    expect(guard.canActivate(pedido('certa'))).toBe(true);
  });

  it('recusa chave errada ou ausente', () => {
    process.env.BOT_API_KEY = 'certa';
    expect(() => guard.canActivate(pedido('errada'))).toThrow(
      UnauthorizedException,
    );
    expect(() => guard.canActivate(pedido())).toThrow(UnauthorizedException);
  });

  it('recusa tudo quando a chave não foi configurada', () => {
    expect(() => guard.canActivate(pedido(''))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(pedido('undefined'))).toThrow(
      UnauthorizedException,
    );
  });
});
