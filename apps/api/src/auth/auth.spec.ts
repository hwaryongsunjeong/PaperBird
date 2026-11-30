import { Test } from '@nestjs/testing';
import { AccountRepository } from './repository.js';
import { AppModule } from '../app.module.js';
import { scryptSync } from 'node:crypto';
import { inspect } from 'node:util';
import { Logger, type INestApplication } from '@nestjs/common';
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  afterEach,
  vi,
} from 'vitest';
import type { AddressInfo } from 'node:net';

describe('계정과 문서 세션', () => {
  let app: INestApplication, base: string;
  beforeAll(async () => {
    app = (
      await Test.createTestingModule({ imports: [AppModule] }).compile()
    ).createNestApplication();
    await app.listen(0, '127.0.0.1');
    base =
      'http://127.0.0.1:' + (app.getHttpServer().address() as AddressInfo).port;
  });
  afterAll(async () => {
    await app.close();
  });
  const origin = 'http://localhost:3001';
  function call(
    path: string,
    body?: unknown,
    cookie = '',
    method = body ? 'POST' : 'GET',
    source = origin,
  ) {
    return fetch(base + path, {
      method,
      headers: {
        Origin: source,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  afterEach(() => vi.restoreAllMocks());
  function expectPublic(value: unknown) {
    expect(JSON.stringify(value)).not.toMatch(/"(password|hash|salt)"\s*:/);
  }
  it('Origin을 우선하고 없을 때만 Referer의 출처를 확인한다', async () => {
    async function status(headers: Record<string, string>) {
      return (await fetch(base + '/auth/login', { method: 'POST', headers }))
        .status;
    }
    expect(await status({})).toBe(403);
    expect(await status({ Referer: 'bad url' })).toBe(403);
    expect(await status({ Origin: 'null', Referer: origin + '/login' })).toBe(
      403,
    );
    expect(await status({ Referer: origin + '/login' })).toBe(400);
  });
  it('가입·초대·문서 접근·세션 만료와 폐기 정책을 적용한다', async () => {
    const spies = [
      ...(
        ['log', 'error', 'warn', 'debug', 'verbose', 'fatal'] as const
      ).flatMap((method) => [
        vi.spyOn(Logger.prototype, method),
        vi.spyOn(Logger, method),
      ]),
      ...(
        ['log', 'info', 'warn', 'error', 'debug', 'trace', 'dir'] as const
      ).map((method) => vi.spyOn(console, method)),
    ];
    const admin = {
      name: '관리자',
      email: 'admin@example.com',
      password: 'safe-password1',
      workspace_name: '회사',
    };
    expect((await call('/auth/me')).status).toBe(401);
    expect(
      (await call('/auth/signup', admin, '', 'POST', 'https://other.example'))
        .status,
    ).toBe(403);
    const registered = await call('/auth/signup', admin);
    expect(registered.status).toBe(201);
    let a = registered.headers.get('set-cookie')!.split(';')[0];
    const owner = await registered.json();
    expectPublic(owner);
    expect(owner.role).toBe('admin');
    expect(await (await call('/workspace', undefined, a)).json()).toMatchObject(
      { id: owner.workspace_id, name: admin.workspace_name },
    );
    expect(Object.keys(owner).sort()).toEqual(
      [
        'id',
        'role',
        'team_id',
        'workspace_id',
        'name',
        'email',
        'status',
      ].sort(),
    );
    const stored = app.get(AccountRepository).passwords.get(owner.id)!;
    expect(stored.hash).toHaveLength(64);
    expect(stored.salt).toHaveLength(32);
    expect(stored.params).toEqual({
      N: 2 ** 17,
      r: 8,
      p: 1,
      maxmem: 256 * 1024 * 1024,
    });
    expect(stored.hash).toEqual(
      scryptSync(admin.password, stored.salt, 64, stored.params),
    );
    expect(registered.headers.get('set-cookie')).toMatch(/HttpOnly/i);
    expect(registered.headers.get('set-cookie')).toMatch(/SameSite=Lax/i);
    const missing = await call('/auth/login', {
      email: 'unknown@example.com',
      password: 'incorrect-password',
    });
    const incorrect = await call('/auth/login', {
      email: admin.email,
      password: 'incorrect-password',
    });
    expect(missing.status).toBe(401);
    expect(await incorrect.json()).toEqual(await missing.json());
    expect((await call('/auth/signup', admin)).status).toBe(409);
    expect(
      (await call('/users/' + owner.id + '/deactivate', {}, a)).status,
    ).toBe(409);
    const team = await (await call('/teams', { name: '개발' }, a)).json();
    const invite = {
      email: 'member@example.com',
      team_id: team.id,
      role: 'member',
    };
    const make = async () => {
      const res = await call('/invites', invite, a);
      expect(res.status).toBe(201);
      return new URL((await res.json()).invite_url).hash.slice(1);
    };
    const accept = {
      email: invite.email,
      password: 'safe-password2',
      name: '직원',
    };
    const expired = await make();
    const now = vi
      .spyOn(Date, 'now')
      .mockReturnValue(Date.now() + 8 * 86400000);
    try {
      expect(
        (await call('/auth/accept', { ...accept, token: expired })).status,
      ).toBe(400);
    } finally {
      now.mockRestore();
    }
    const priorLogin = await call('/auth/login', {
      email: admin.email,
      password: admin.password,
    });
    const priorCookie = priorLogin.headers.get('set-cookie')!.split(';')[0];
    const old = vi
      .spyOn(Date, 'now')
      .mockReturnValue(Date.now() + 2 * 86400000);
    try {
      expect((await call('/auth/me', undefined, priorCookie)).status).toBe(401);
      const expiredLogout = await call('/auth/logout', {}, a);
      expect(expiredLogout.ok).toBe(true);
      expect(expiredLogout.headers.get('set-cookie')).toMatch(
        /^pb_session=;.*Expires=Thu, 01 Jan 1970/i,
      );
    } finally {
      old.mockRestore();
    }
    expect((await call('/auth/me', undefined, a)).status).toBe(401);
    const anonymousLogout = await call('/auth/logout', {});
    expect(anonymousLogout.ok).toBe(true);
    expect(anonymousLogout.headers.get('set-cookie')).toMatch(/^pb_session=;/);
    const renewed = await call('/auth/login', {
      email: admin.email,
      password: admin.password,
    });
    a = renewed.headers.get('set-cookie')!.split(';')[0];
    const token = await make();
    expect(
      (
        await call('/auth/accept', {
          ...accept,
          email: 'another@example.com',
          token,
        })
      ).status,
    ).toBe(400);
    const otherBrowser = await call('/auth/login', {
      email: admin.email,
      password: admin.password,
    });
    const previousCookie = otherBrowser.headers
      .get('set-cookie')!
      .split(';')[0];
    const joined = await call(
      '/auth/accept',
      { ...accept, token },
      previousCookie,
    );
    expect((await call('/auth/me', undefined, previousCookie)).status).toBe(
      401,
    );
    const joinedBody = await joined.json();
    expectPublic(joinedBody);
    const acceptedCookie = joined.headers.get('set-cookie')!.split(';')[0];
    expect(
      await (await call('/auth/me', undefined, acceptedCookie)).json(),
    ).toEqual(joinedBody);
    expect(joinedBody).toMatchObject({
      role: 'member',
      team_id: team.id,
      workspace_id: owner.workspace_id,
    });
    expect((await call('/auth/accept', { ...accept, token })).status).toBe(400);
    const login = await call(
      '/auth/login',
      {
        email: accept.email,
        password: accept.password,
      },
      acceptedCookie,
    );
    expectPublic(await login.json());
    expect((await call('/auth/me', undefined, acceptedCookie)).status).toBe(
      401,
    );
    const users = await call('/users', undefined, a);
    expect(users.ok).toBe(true);
    expectPublic(await users.json());
    const m = login.headers.get('set-cookie')!.split(';')[0];
    const input = {
      name: ' QA',
      key: 'QA',
      icon: 'layers',
      description: '품질',
    };
    expect((await call('/spaces')).status).toBe(401);
    expect((await call('/templates/favorites')).status).toBe(401);
    expect((await call('/spaces', input, a)).status).toBe(403);
    const space = await (await call('/spaces', input, m)).json();
    expect(space.workspace_id).toBe(owner.workspace_id);
    const spacePath = '/spaces/' + space.space_id;
    const rename = { name: '품질 검증' };
    for (const path of ['/spaces/default', spacePath]) {
      expect((await call(path, rename, a, 'PATCH')).status).toBe(403);
      expect((await call(path, undefined, a, 'DELETE')).status).toBe(403);
    }
    const catalog = await (await call('/templates', undefined, m)).json();
    const favorite = '/templates/' + catalog[0].id + '/favorite';
    expect(await (await call(favorite, undefined, m, 'PUT')).json()).toContain(
      catalog[0].id,
    );
    expect(
      await (await call('/templates/favorites', undefined, a)).json(),
    ).toEqual([]);
    expect(
      await (await call('/templates/favorites', undefined, m)).json(),
    ).toEqual([catalog[0].id]);
    expect(await (await call(favorite, undefined, m, 'DELETE')).json()).toEqual(
      [],
    );
    expect((await call('/invites', invite, m)).status).toBe(403);
    expect((await call('/documents', {}, a)).status).toBe(403);
    const doc = await (
      await call('/documents', { space_id: space.space_id }, m)
    ).json();
    expect(doc.created_by).toBe(
      (await (await call('/auth/me', undefined, m)).json()).id,
    );
    expect(
      await (await call('/documents/' + doc.document_id, undefined, a)).json(),
    ).not.toHaveProperty('sections');
    const scoped = '/documents/tree?space_id=' + space.space_id;
    expect((await call(spacePath, undefined, a, 'DELETE')).status).toBe(403);
    expect((await call(spacePath, undefined, m, 'DELETE')).status).toBe(409);
    const metadata = await (await call(scoped, undefined, a)).json();
    expect(Object.keys(metadata[0]).sort()).toEqual(
      ['title', 'authors', 'created_at', 'updated_at'].sort(),
    );
    const teammate = async (email: string, role: 'lead' | 'executive') => {
      const invitation = await call('/invites', { ...invite, email, role }, a);
      const token = new URL((await invitation.json()).invite_url).hash.slice(1);
      const user = await (
        await call('/auth/accept', { ...accept, email, token })
      ).json();
      const res = await call('/auth/login', {
        email,
        password: accept.password,
      });
      return {
        id: user.id,
        cookie: res.headers.get('set-cookie')!.split(';')[0],
      };
    };
    const reader = await teammate('reader@example.com', 'lead'),
      coauthor = await teammate('coauthor@example.com', 'executive');
    for (const cookie of [m, reader.cookie, coauthor.cookie]) {
      const created = await call('/spaces', { ...input, key: 'TEMP' }, cookie);
      expect(created.status).toBe(201);
      const path = '/spaces/' + (await created.json()).space_id;
      expect((await call(path, rename, cookie, 'PATCH')).status).toBe(200);
      expect((await call(path, undefined, cookie, 'DELETE')).status).toBe(200);
      expect((await call(path, undefined, cookie)).status).toBe(404);
    }
    const path = '/documents/' + doc.document_id;
    expect((await call(path, undefined, reader.cookie)).status).toBe(403);
    expect(
      (
        await call(
          path,
          { authors: [doc.created_by, coauthor.id], reader_ids: [reader.id] },
          m,
          'PATCH',
        )
      ).status,
    ).toBe(200);
    expect((await call(path, undefined, reader.cookie)).status).toBe(200);
    expect(
      (await call(path, { title: '편집' }, reader.cookie, 'PATCH')).status,
    ).toBe(403);
    expect(
      (await call(path, { title: '편집' }, coauthor.cookie, 'PATCH')).status,
    ).toBe(200);
    expect(
      (await call(path, undefined, coauthor.cookie, 'DELETE')).status,
    ).toBe(403);
    expect((await call(path, undefined, m, 'DELETE')).ok).toBe(true);
    expect(
      (await call('/users/' + doc.created_by + '/deactivate', {}, a)).ok,
    ).toBe(true);
    expect((await call('/auth/me', undefined, m)).status).toBe(401);
    expect((await call('/auth/logout', {}, a)).ok).toBe(true);
    expect((await call('/auth/me', undefined, a)).status).toBe(401);
    const logged = inspect(
      spies.flatMap((spy) => spy.mock.calls),
      { depth: null },
    );
    for (const secret of [
      admin.password,
      accept.password,
      'incorrect-password',
    ])
      expect(logged).not.toContain(secret);
  }, 30000);
});
