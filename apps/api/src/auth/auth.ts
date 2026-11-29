import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Get,
  Inject,
  Injectable,
  Module,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  acceptInviteSchema,
  loginSchema,
  signupSchema,
  createInviteSchema,
  createTeamSchema,
  type Account,
} from '@paperbird/schemas';
import type { Request, Response } from 'express';
import { Accounts, sessionLifetime, webOrigin } from './service.js';
import { AccountRepository, MemoryAccounts } from './repository.js';
type SessionRequest = Request & { currentUser: Account };
const cookieName = 'pb_session';
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  secure: process.env.NODE_ENV === 'production',
});
function token(req: Request) {
  return (
    req.headers.cookie
      ?.split(';')
      .map((v) => v.trim())
      .find((v) => v.startsWith(cookieName + '='))
      ?.slice(cookieName.length + 1) ?? ''
  );
}
function parse<T>(
  schema: {
    safeParse(value: unknown): { success: true; data: T } | { success: false };
  },
  value: unknown,
) {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException('입력한 값을 확인하세요.');
  return result.data;
}
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
    let origin = req.headers.origin;
    if (origin === undefined && req.headers.referer) {
      try {
        origin = new URL(req.headers.referer).origin;
      } catch {
        throw new ForbiddenException();
      }
    }
    if (origin !== webOrigin()) throw new ForbiddenException();
    return true;
  }
}
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(Accounts) private accounts: Accounts) {}
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<SessionRequest>();
    req.currentUser = this.accounts.current(token(req));
    return true;
  }
}
@Injectable()
class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    return (
      ctx.switchToHttp().getRequest<SessionRequest>().currentUser.role ===
      'admin'
    );
  }
}
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<SessionRequest>().currentUser,
);
@Controller('auth')
class AuthController {
  constructor(@Inject(Accounts) private accounts: Accounts) {}
  private session(user: Account, req: Request, res: Response) {
    const previous = token(req);
    if (previous) this.accounts.end(previous);
    res.cookie(cookieName, this.accounts.start(user), {
      ...cookieOptions(),
      maxAge: sessionLifetime,
    });
    return user;
  }
  @Post('signup') async signup(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.session(
      await this.accounts.signup(parse(signupSchema, body)),
      req,
      res,
    );
  }
  @Post('login') async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.session(
      await this.accounts.login(parse(loginSchema, body)),
      req,
      res,
    );
  }
  @Post('accept') async accept(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.session(
      await this.accounts.accept(parse(acceptInviteSchema, body)),
      req,
      res,
    );
  }
  @UseGuards(AuthGuard) @Get('me') me(@CurrentUser() user: Account) {
    return user;
  }
  @Post('logout') logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.accounts.end(token(req));
    res.clearCookie(cookieName, cookieOptions());
    return { success: true };
  }
}
@UseGuards(AuthGuard)
@Controller('workspace')
class WorkspaceController {
  constructor(@Inject(Accounts) private accounts: Accounts) {}
  @Get() workspace() {
    return this.accounts.repo.workspace;
  }
}
@UseGuards(AuthGuard, AdminGuard)
@Controller()
class Administration {
  constructor(@Inject(Accounts) private accounts: Accounts) {}
  @Get('users') users() {
    return Array.from(this.accounts.repo.accounts.values());
  }
  @Get('teams') teams() {
    return Array.from(this.accounts.repo.teams.values());
  }
  @Post('teams') team(@CurrentUser() u: Account, @Body() body: unknown) {
    return this.accounts.team(u, parse(createTeamSchema, body).name);
  }
  @Post('invites') invite(@CurrentUser() u: Account, @Body() body: unknown) {
    return this.accounts.invite(u, parse(createInviteSchema, body));
  }
  @Post('users/:id/deactivate') deactivate(@Param('id') id: string) {
    return this.accounts.deactivate(id);
  }
}
@Module({
  providers: [
    Accounts,
    { provide: AccountRepository, useClass: MemoryAccounts },
    AuthGuard,
    AdminGuard,
    { provide: APP_GUARD, useClass: OriginGuard },
  ],
  controllers: [AuthController, Administration, WorkspaceController],
  exports: [AuthGuard, Accounts],
})
export class AuthModule {}
