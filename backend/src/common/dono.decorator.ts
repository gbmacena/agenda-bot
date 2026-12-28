import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** O id de quem está com a sessão aberta. Só em rota com JwtAuthGuard. */
export const Dono = createParamDecorator(
  (_: unknown, contexto: ExecutionContext): string =>
    contexto.switchToHttp().getRequest<{ user: { id: string } }>().user.id,
);
