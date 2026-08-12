import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Injects the JWT payload ({ sub, role, email, name }) set by JwtStrategy. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().user;
});
