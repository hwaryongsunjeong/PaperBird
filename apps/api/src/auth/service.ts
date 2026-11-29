import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  createHash,
} from 'node:crypto';
import { promisify } from 'node:util';
import type {
  Account,
  acceptInviteSchema,
  signupSchema,
  loginSchema,
  createInviteSchema,
} from '@paperbird/schemas';
import { AccountRepository } from './repository.js';
const derive = promisify(scrypt);
export const webOrigin = () =>
  process.env.WEB_DEV_ORIGIN ?? 'http://localhost:3001';
export const sessionLifetime = 86400000;
const digest = (token: string) =>
  createHash('sha256').update(token).digest('hex');
async function credential(password: string) {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: (await derive(password, salt, 64)) as Buffer };
}
@Injectable()
export class Accounts {
  constructor(@Inject(AccountRepository) readonly repo: AccountRepository) {}
  async signup(input: typeof signupSchema._output) {
    const secret = await credential(input.password);
    if (this.repo.workspace)
      throw new ConflictException('이미 워크스페이스가 있습니다.');
    const workspace = { id: randomUUID(), name: input.workspace_name };
    this.repo.workspace = workspace;
    return this.save(input, workspace.id, 'admin', null, secret);
  }
  private save(
    input: { name: string; email: string },
    workspace_id: string,
    role: Account['role'],
    team_id: string | null,
    secret: Awaited<ReturnType<typeof credential>>,
  ) {
    const user: Account = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      workspace_id,
      role,
      team_id,
      status: 'active',
    };
    this.repo.accounts.set(user.id, user);
    this.repo.passwords.set(user.id, secret);
    return user;
  }
  async login(input: typeof loginSchema._output) {
    const user = Array.from(this.repo.accounts.values()).find(
      (u) => u.email === input.email,
    );
    const secret = user && this.repo.passwords.get(user.id);
    const candidate = (await derive(
      input.password,
      secret?.salt ?? 'paperbird-missing',
      64,
    )) as Buffer;
    if (
      !secret ||
      !timingSafeEqual(candidate, secret.hash) ||
      user.status !== 'active'
    )
      throw new UnauthorizedException('이메일 또는 비밀번호를 확인하세요.');
    return user;
  }
  start(user: Account) {
    const token = randomBytes(32).toString('hex');
    this.repo.sessions.set(digest(token), {
      user_id: user.id,
      expires_at: Date.now() + sessionLifetime,
    });
    return token;
  }
  end(token: string) {
    this.repo.sessions.delete(digest(token));
  }
  current(token: string) {
    const session = this.repo.sessions.get(digest(token));
    const user = session && this.repo.accounts.get(session.user_id);
    if (
      !session ||
      session.expires_at <= Date.now() ||
      user?.status !== 'active'
    ) {
      this.end(token);
      throw new UnauthorizedException();
    }
    return user;
  }
  team(user: Account, name: string) {
    const team = { id: randomUUID(), workspace_id: user.workspace_id, name };
    this.repo.teams.set(team.id, team);
    return team;
  }
  invite(user: Account, input: typeof createInviteSchema._output) {
    if (this.repo.teams.get(input.team_id)?.workspace_id !== user.workspace_id)
      throw new BadRequestException('팀을 확인하세요.');
    const token = randomBytes(32).toString('hex'),
      expires_at = Date.now() + 7 * 86400000;
    this.repo.invites.set(digest(token), { ...input, expires_at });
    const result = {
      ...input,
      id: randomUUID(),
      expires_at: new Date(expires_at).toISOString(),
    };
    if (process.env.NODE_ENV === 'production') return result;
    const invite_url = webOrigin() + '/accept#' + token;
    if (process.env.NODE_ENV !== 'test') new Logger('초대').log(invite_url);
    return { ...result, invite_url };
  }
  async accept(input: typeof acceptInviteSchema._output) {
    const key = digest(input.token);
    const check = () => {
      const invite = this.repo.invites.get(key);
      if (
        !invite ||
        invite.expires_at <= Date.now() ||
        invite.email !== input.email
      )
        throw new BadRequestException('초대를 확인하세요.');
      if (
        Array.from(this.repo.accounts.values()).some(
          (u) => u.email === input.email,
        )
      )
        throw new ConflictException('이미 가입한 이메일입니다.');
      return invite;
    };
    check();
    const secret = await credential(input.password);
    const invite = check();
    this.repo.invites.delete(key);
    return this.save(
      input,
      this.repo.teams.get(invite.team_id)!.workspace_id,
      invite.role,
      invite.team_id,
      secret,
    );
  }
  deactivate(id: string) {
    const user = this.repo.accounts.get(id);
    if (!user) throw new NotFoundException();
    if (
      user.role === 'admin' &&
      user.status === 'active' &&
      !Array.from(this.repo.accounts.values()).some(
        (u) => u.id !== id && u.status === 'active' && u.role === 'admin',
      )
    )
      throw new ConflictException('마지막 관리자는 비활성화할 수 없습니다.');
    user.status = 'inactive';
    for (const [key, s] of this.repo.sessions)
      if (s.user_id === id) this.repo.sessions.delete(key);
    return user;
  }
}
