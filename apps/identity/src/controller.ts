import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  parse,
  email,
  password,
  name,
  uuid,
  role,
  rows,
  write,
  transaction,
  token,
  digest,
  cookie,
  cookies,
  fail,
  page,
  pageQuery,
  cursor,
} from '@paperbird/server';
import { Identity, hashPassword, verifyPassword } from './auth.js';
@Controller('v1')
export class IdentityController {
  constructor(private readonly identity: Identity) {}
  @Get('auth/me') me(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.identity.me(req, res);
  }
  @Post('auth/signup') async signup(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() input: unknown,
  ) {
    await this.identity.mutation(req);
    const b = parse(
      z.object({ email, password, name, companyName: name }).strict(),
      input,
    );
    await this.identity.throttle(req);
    const passwordHash = await hashPassword(b.password);
    const result = await transaction(this.identity.db, async (db) => {
      const id = randomUUID(),
        companyId = randomUUID();
      await write(
        db,
        'INSERT INTO users (id,email,name,password_hash) VALUES (?,?,?,?)',
        [id, b.email, b.name, passwordHash],
      );
      await write(db, 'INSERT INTO companies (id,name) VALUES (?,?)', [
        companyId,
        b.companyName,
      ]);
      await write(
        db,
        "INSERT INTO memberships (id,company_id,user_id,role) VALUES (?,?,?,'admin')",
        [randomUUID(), companyId, id],
      );
      return {
        id,
        companyId,
        session: await this.identity.session(db, req, id),
      };
    });
    this.identity.setSession(res, result.session);
    return {
      userId: result.id,
      companyId: result.companyId,
      csrfToken: result.session.csrfToken,
    };
  }
  @Post('auth/login') async login(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() input: unknown,
  ) {
    await this.identity.mutation(req);
    const b = parse(
      z.object({ email, password: z.string().min(1).max(128) }).strict(),
      input,
    );
    await this.identity.throttle(req);
    const result = await this.identity.loginAttempt(req, b.email, async () => {
      const [user] = await rows<{ id: string; password_hash: string }>(
        this.identity.db,
        "SELECT id,password_hash FROM users WHERE email=? AND status='active'",
        [b.email],
      );
      const valid = await verifyPassword(
        b.password,
        user?.password_hash ??
          'scrypt$00000000000000000000000000000000$' + '0'.repeat(128),
      );
      if (!valid || !user)
        fail(401, 'LOGIN_FAILED', '이메일 또는 비밀번호가 올바르지 않습니다.');
      const session = await transaction(this.identity.db, async (db) => {
        const [latest] = await rows<{ password_hash: string }>(
          db,
          "SELECT password_hash FROM users WHERE id=? AND status='active' FOR UPDATE",
          [user.id],
        );
        if (
          !latest ||
          (latest.password_hash !== user.password_hash &&
            !(await verifyPassword(b.password, latest.password_hash)))
        )
          fail(
            401,
            'LOGIN_FAILED',
            '이메일 또는 비밀번호가 올바르지 않습니다.',
          );
        return this.identity.session(db, req, user.id);
      });
      return { userId: user.id, session };
    });
    this.identity.setSession(res, result.session);
    return { userId: result.userId, csrfToken: result.session.csrfToken };
  }
  @Post('auth/logout') async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.identity.mutation(req);
    const session = cookies(req).pb_session;
    if (session)
      await write(this.identity.db, 'DELETE FROM sessions WHERE token_hash=?', [
        digest(session),
      ]);
    cookie(res, 'pb_session', '', 0);
    cookie(res, 'pb_csrf', '', 0);
    return { ok: true };
  }
  @Get('companies/:companyId/spaces') async spaces(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('companyId') id: string,
  ) {
    parse(uuid, id);
    await this.identity.membership(req, id);
    const me = await this.identity.me(req, res);
    return {
      items: 'spaces' in me ? me.spaces.filter((s) => s.companyId === id) : [],
    };
  }
  @Post('companies/:companyId/spaces') async createSpace(
    @Req() req: Request,
    @Param('companyId') id: string,
    @Body() input: unknown,
  ) {
    parse(uuid, id);
    await this.identity.mutation(req);
    const b = parse(
      z
        .object({
          name,
          color: z
            .string()
            .regex(/^#[0-9a-fA-F]{6}$/)
            .default('#7A1F2E'),
          gameId: z.string().max(100).nullable().default(null),
          memberIds: z.array(uuid).max(200).default([]),
        })
        .strict(),
      input,
    );
    return transaction(this.identity.db, async (db) => {
      await this.identity.membership(req, id, true, db);
      const spaceId = randomUUID();
      await write(
        db,
        'INSERT INTO spaces (id,company_id,name,color,game_id) VALUES (?,?,?,?,?)',
        [spaceId, id, b.name, b.color, b.gameId],
      );
      for (const userId of new Set(b.memberIds)) {
        const [member] = await rows(
          db,
          "SELECT id FROM memberships WHERE company_id=? AND user_id=? AND status='active'",
          [id, userId],
        );
        if (!member)
          fail(
            400,
            'INVALID_MEMBER',
            '회사의 활성 구성원만 추가할 수 있습니다.',
          );
        await write(
          db,
          'INSERT INTO space_memberships (space_id,user_id) VALUES (?,?)',
          [spaceId, userId],
        );
      }
      return { id: spaceId, companyId: id, ...b };
    });
  }
  @Get('companies/:companyId/members') async members(
    @Req() req: Request,
    @Param('companyId') companyId: string,
  ) {
    parse(uuid, companyId);
    await this.identity.membership(req, companyId);
    const q = parse(pageQuery.extend({ spaceId: uuid.optional() }), req.query);
    const members = await rows<{
      id: string;
      name: string;
      email: string;
      role: string;
      teamId: string | null;
      status: string;
    }>(
      this.identity.db,
      'SELECT u.id,u.name,u.email,m.role,m.team_id AS teamId,m.status FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.company_id=? AND u.id>? AND LOCATE(?,u.name)>0 AND (? IS NULL OR EXISTS(SELECT 1 FROM space_memberships sm WHERE sm.user_id=u.id AND sm.space_id=?)) ORDER BY u.id LIMIT ?',
      [
        companyId,
        cursor(q.cursor),
        q.q,
        q.spaceId ?? null,
        q.spaceId ?? null,
        q.limit + 1,
      ],
    );
    return page(members, q.limit);
  }
  @Get('companies/:companyId/members/:userId') async member(
    @Req() req: Request,
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
  ) {
    parse(uuid, companyId);
    parse(uuid, userId);
    await this.identity.membership(req, companyId);
    const [member] = await rows<{
      id: string;
      name: string;
      role: string;
      teamId: string | null;
      status: string;
    }>(
      this.identity.db,
      'SELECT u.id,u.name,m.role,m.team_id AS teamId,m.status FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.company_id=? AND u.id=?',
      [companyId, userId],
    );
    if (!member) fail(404, 'MEMBER_NOT_FOUND', '구성원을 찾을 수 없습니다.');
    const spaces = await rows<{ id: string }>(
      this.identity.db,
      'SELECT sm.space_id AS id FROM space_memberships sm JOIN spaces s ON s.id=sm.space_id WHERE sm.user_id=? AND s.company_id=? AND s.deleted_at IS NULL',
      [userId, companyId],
    );
    return { ...member, spaceIds: spaces.map((s) => s.id) };
  }
  @Patch('companies/:companyId/members/:userId') async changeMember(
    @Req() req: Request,
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Body() input: unknown,
  ) {
    parse(uuid, companyId);
    parse(uuid, userId);
    await this.identity.mutation(req);
    const b = parse(
      z
        .object({
          role: role.optional(),
          status: z.enum(['active', 'disabled']).optional(),
          teamName: name.nullable().optional(),
          spaceIds: z.array(uuid).max(200).optional(),
        })
        .strict(),
      input,
    );
    return transaction(this.identity.db, async (db) => {
      await rows(db, 'SELECT id FROM companies WHERE id=? FOR UPDATE', [
        companyId,
      ]);
      await this.identity.membership(req, companyId, true, db);
      const [member] = await rows<{
        role: string;
        status: string;
        team_id: string | null;
      }>(
        db,
        'SELECT role,status,team_id FROM memberships WHERE company_id=? AND user_id=? FOR UPDATE',
        [companyId, userId],
      );
      if (!member) fail(404, 'MEMBER_NOT_FOUND', '구성원을 찾을 수 없습니다.');
      const nextRole = b.role ?? member.role,
        nextStatus = b.status ?? member.status;
      if (
        member.role === 'admin' &&
        member.status === 'active' &&
        (nextRole !== 'admin' || nextStatus !== 'active')
      ) {
        const active = await rows(
          db,
          "SELECT id FROM memberships WHERE company_id=? AND role='admin' AND status='active'",
          [companyId],
        );
        if (active.length <= 1)
          fail(
            409,
            'LAST_ADMIN',
            '마지막 관리자는 비활성화하거나 역할을 변경할 수 없습니다.',
          );
      }
      const teamId =
        nextRole === 'admin'
          ? null
          : b.teamName === undefined
            ? member.team_id
            : await this.identity.team(db, companyId, b.teamName ?? undefined);
      await write(
        db,
        'UPDATE memberships SET role=?,status=?,team_id=? WHERE company_id=? AND user_id=?',
        [nextRole, nextStatus, teamId, companyId, userId],
      );
      if (b.spaceIds) {
        await write(
          db,
          'DELETE sm FROM space_memberships sm JOIN spaces s ON s.id=sm.space_id WHERE s.company_id=? AND sm.user_id=?',
          [companyId, userId],
        );
        for (const spaceId of new Set(b.spaceIds)) {
          const [space] = await rows(
            db,
            'SELECT id FROM spaces WHERE company_id=? AND id=? AND deleted_at IS NULL',
            [companyId, spaceId],
          );
          if (!space)
            fail(400, 'INVALID_SPACE', '회사에 속하지 않는 스페이스입니다.');
          await write(
            db,
            'INSERT INTO space_memberships (space_id,user_id) VALUES (?,?)',
            [spaceId, userId],
          );
        }
      }
      return { id: userId, role: nextRole, status: nextStatus, teamId };
    });
  }
  @Post('companies/:companyId/invites') async invite(
    @Req() req: Request,
    @Param('companyId') companyId: string,
    @Body() input: unknown,
  ) {
    parse(uuid, companyId);
    await this.identity.mutation(req);
    const b = parse(
      z
        .object({
          email,
          role: z.enum(['member', 'leader', 'executive']),
          teamName: name.optional(),
          spaceIds: z.array(uuid).max(200).default([]),
        })
        .strict(),
      input,
    );
    return transaction(this.identity.db, async (db) => {
      await this.identity.membership(req, companyId, true, db);
      const id = randomUUID(),
        inviteToken = token(),
        expiresAt = new Date(Date.now() + 7 * 86400000),
        teamId = await this.identity.team(db, companyId, b.teamName);
      await write(
        db,
        'INSERT INTO invites (id,company_id,email,role,team_id,token_hash,expires_at) VALUES (?,?,?,?,?,?,?)',
        [
          id,
          companyId,
          b.email,
          b.role,
          teamId,
          digest(inviteToken),
          expiresAt,
        ],
      );
      for (const spaceId of new Set(b.spaceIds)) {
        const [space] = await rows(
          db,
          'SELECT id FROM spaces WHERE id=? AND company_id=? AND deleted_at IS NULL',
          [spaceId, companyId],
        );
        if (!space)
          fail(400, 'INVALID_SPACE', '회사에 속하지 않는 스페이스입니다.');
        await write(
          db,
          'INSERT INTO invite_spaces (invite_id,space_id) VALUES (?,?)',
          [id, spaceId],
        );
      }
      return { id, token: inviteToken, expiresAt, delivery: 'manual' };
    });
  }
  @Post('invites/:token/accept') async accept(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('token') inviteToken: string,
    @Body() input: unknown,
  ) {
    parse(z.string().regex(/^[A-Za-z0-9_-]{43}$/), inviteToken);
    await this.identity.mutation(req);
    const b = parse(
      z
        .object({ email, name: name.optional(), password: password.optional() })
        .strict(),
      input,
    );
    await this.identity.throttle(req);
    const signed = await this.identity.user(req);
    const passwordHash =
      !signed && b.password ? await hashPassword(b.password) : null;
    const result = await transaction(this.identity.db, async (db) => {
      const [invite] = await rows<{
        id: string;
        company_id: string;
        email: string;
        role: string;
        team_id: string | null;
      }>(
        db,
        'SELECT id,company_id,email,role,team_id FROM invites WHERE token_hash=? AND accepted_at IS NULL AND expires_at>UTC_TIMESTAMP(3) FOR UPDATE',
        [digest(inviteToken)],
      );
      if (!invite || invite.email !== b.email)
        fail(404, 'INVITE_INVALID', '초대를 사용할 수 없습니다.');
      let userId = signed?.id;
      if (signed && signed.email !== invite.email)
        fail(
          403,
          'INVITE_EMAIL_MISMATCH',
          '초대받은 이메일로 로그인해 주세요.',
        );
      if (!userId) {
        const existing = await rows(db, 'SELECT id FROM users WHERE email=?', [
          b.email,
        ]);
        if (existing.length)
          fail(
            401,
            'LOGIN_REQUIRED',
            '기존 계정으로 로그인한 뒤 초대를 수락해 주세요.',
          );
        if (!b.name || !passwordHash)
          fail(400, 'ACCOUNT_REQUIRED', '이름과 비밀번호를 입력해 주세요.');
        userId = randomUUID();
        await write(
          db,
          'INSERT INTO users (id,email,name,password_hash) VALUES (?,?,?,?)',
          [userId, b.email, b.name, passwordHash],
        );
      }
      await write(
        db,
        'INSERT INTO memberships (id,company_id,user_id,team_id,role) VALUES (?,?,?,?,?)',
        [randomUUID(), invite.company_id, userId, invite.team_id, invite.role],
      );
      await write(
        db,
        'INSERT INTO space_memberships (space_id,user_id) SELECT i.space_id,? FROM invite_spaces i JOIN spaces s ON s.id=i.space_id WHERE i.invite_id=? AND s.deleted_at IS NULL',
        [userId, invite.id],
      );
      await write(
        db,
        'UPDATE invites SET accepted_at=UTC_TIMESTAMP(3) WHERE id=?',
        [invite.id],
      );
      return {
        companyId: invite.company_id,
        session: await this.identity.session(db, req, userId),
      };
    });
    this.identity.setSession(res, result.session);
    return { companyId: result.companyId, csrfToken: result.session.csrfToken };
  }
}
