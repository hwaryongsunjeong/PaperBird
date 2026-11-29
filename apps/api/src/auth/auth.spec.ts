import { Test } from '@nestjs/testing';
import { AccountRepository } from './repository.js';
import { AppModule } from '../app.module.js';
import type { INestApplication } from '@nestjs/common';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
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
    expect(stored.hash.toString()).not.toBe(admin.password);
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
    const old = vi
      .spyOn(Date, 'now')
      .mockReturnValue(Date.now() + 2 * 86400000);
    try {
      expect((await call('/auth/me', undefined, a)).status).toBe(401);
    } finally {
      old.mockRestore();
    }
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
    const joined = await call('/auth/accept', { ...accept, token });
    expect(await joined.json()).toMatchObject({
      role: 'member',
      team_id: team.id,
      workspace_id: owner.workspace_id,
    });
    expect((await call('/auth/accept', { ...accept, token })).status).toBe(400);
    const login = await call('/auth/login', {
      email: accept.email,
      password: accept.password,
    });
    const m = login.headers.get('set-cookie')!.split(';')[0];
    expect((await call('/invites', invite, m)).status).toBe(403);
    expect((await call('/documents', {}, a)).status).toBe(403);
    const doc = await (await call('/documents', {}, m)).json();
    expect(doc.created_by).toBe(
      (await (await call('/auth/me', undefined, m)).json()).id,
    );
    expect(
      await (await call('/documents/' + doc.document_id, undefined, a)).json(),
    ).not.toHaveProperty('sections');
    const teammate = async (email: string) => {
      const invitation = await call(
        '/invites',
        { ...invite, email, role: 'lead' },
        a,
      );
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
    const reader = await teammate('reader@example.com'),
      coauthor = await teammate('coauthor@example.com');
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
  });
});
