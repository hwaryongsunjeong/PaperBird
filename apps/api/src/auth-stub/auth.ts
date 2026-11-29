import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  createParamDecorator,
  Module,
} from '@nestjs/common';
import { userSchema, type User } from '@paperbird/schemas';
import type { Request } from 'express';
// #27 연결 전 임시: 인증된 세션으로 교체할 경계.
type StubRequest = Request & { currentUser: User };
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<StubRequest>();
    const h = req.headers;
    const result = userSchema.safeParse({
      id: h['x-user-id'],
      role: h['x-user-role'],
      workspace_id: h['x-workspace-id'],
    });
    if (!result.success) throw new UnauthorizedException();
    req.currentUser = result.data;
    return true;
  }
}
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<StubRequest>().currentUser,
);
@Module({ providers: [AuthGuard], exports: [AuthGuard] })
export class AuthStubModule {}
