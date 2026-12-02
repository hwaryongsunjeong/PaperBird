// Isolated local fixtures only. Requires Chrome + playwright-core via NODE_PATH.
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({ channel: 'chrome' });
const origin = 'http://localhost:3960',
  suffix = randomUUID(),
  password = 'Pb!' + randomUUID() + '7';
const tokens = new WeakMap();
async function request(ctx, service, path, method = 'GET', data, status = 200) {
  const response = await ctx.request.fetch(
    `http://localhost:${service === 'identity' ? 4010 : 4020}/v1${path}`,
    {
      method,
      data,
      headers: {
        Origin: origin,
        ...(method === 'GET' ? {} : { 'X-CSRF-Token': tokens.get(ctx) ?? '' }),
      },
    },
  );
  assert.equal(
    response.status(),
    status,
    `${method} ${path.replace(/invites\/[^/]+/, 'invites/[token]')}`,
  );
  const value = await response.json();
  if (value.csrfToken) tokens.set(ctx, value.csrfToken);
  return value;
}
try {
  const admin = await browser.newContext(),
    author = await browser.newContext(),
    reviewer = await browser.newContext();
  await request(admin, 'identity', '/auth/me');
  const adminEmail = `review-admin-${suffix}@example.test`;
  const registered = await request(
    admin,
    'identity',
    '/auth/signup',
    'POST',
    {
      email: adminEmail,
      password,
      name: '검사 관리자',
      companyName: '회귀 ' + suffix,
    },
    201,
  );
  const company = registered.companyId;
  const space = await request(
    admin,
    'identity',
    `/companies/${company}/spaces`,
    'POST',
    { name: '회귀 스페이스' },
    201,
  );
  async function join(ctx, name, role) {
    const email = `review-${name}-${suffix}@example.test`;
    const invite = await request(
      admin,
      'identity',
      `/companies/${company}/invites`,
      'POST',
      { email, role, spaceIds: [space.id] },
      201,
    );
    await request(ctx, 'identity', '/auth/me');
    await request(
      ctx,
      'identity',
      `/invites/${invite.token}/accept`,
      'POST',
      { email, password, name },
      201,
    );
    const me = await request(ctx, 'identity', '/auth/me');
    return { email, id: me.user.id };
  }
  const writer = await join(author, 'author', 'member'),
    checker = await join(reviewer, 'reviewer', 'leader');
  const p = await author.newPage();
  p.setDefaultTimeout(12000);
  p.on('dialog', (d) => d.accept());
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(origin + '/workspace');
  await p.getByRole('button', { name: '회귀 스페이스', exact: true }).click();
  await p.getByRole('button', { name: '새 문서', exact: true }).click();
  await p.getByLabel('문서 제목', { exact: true }).fill('보관할 미저장 초안');
  await request(author, 'identity', '/auth/logout', 'POST', undefined, 201);
  await p.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await p.getByRole('heading', { name: '로그인', exact: true }).waitFor();
  async function login(email) {
    await p.getByLabel('이메일', { exact: true }).fill(email);
    await p.getByLabel('비밀번호', { exact: true }).fill(password);
    await p.getByRole('button', { name: '로그인', exact: true }).click();
  }
  await login(adminEmail);
  await p.getByRole('button', { name: '로그아웃', exact: true }).waitFor();
  assert.equal(
    await p.getByLabel('문서 제목', { exact: true }).count(),
    0,
    'another account must not see the draft',
  );
  await p.getByRole('button', { name: '로그아웃', exact: true }).click();
  await login(writer.email);
  await p.getByLabel('문서 제목', { exact: true }).waitFor();
  assert.equal(
    await p.getByLabel('문서 제목', { exact: true }).inputValue(),
    '보관할 미저장 초안',
  );
  await p
    .getByText('저장하지 않은 문서 초안을 복원했어요.', { exact: false })
    .waitFor();
  console.log(
    'PASS expired session preserves draft; other principal cannot see it; owner recovers it',
  );
  // Create a different document to test review comments without changing the unsaved draft.
  await request(author, 'identity', '/auth/me');
  const doc = await request(
    author,
    'document',
    `/spaces/${space.id}/documents`,
    'POST',
    {
      title: '코멘트 회귀 문서',
      reviewerId: checker.id,
      content: {
        schemaVersion: 1,
        blocks: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: '본문', styles: {} }],
          },
        ],
      },
    },
    201,
  );
  const r = await reviewer.newPage();
  r.setDefaultTimeout(12000);
  r.on('pageerror', (e) => errors.push(e.message));
  await r.goto(origin + '/workspace');
  await r.getByRole('button', { name: '회귀 스페이스', exact: true }).click();
  await r.getByRole('button', { name: /코멘트 회귀 문서/ }).click();
  const commentsPath = `/spaces/${space.id}/documents/${doc.id}/comments`;
  let posted = false;
  await r.route('**' + commentsPath, async (route) => {
    if (route.request().method() === 'POST') {
      posted = true;
      return route.continue();
    }
    if (posted) return route.abort('failed');
    return route.continue();
  });
  await r.getByLabel('코멘트', { exact: true }).fill('한 번만 등록');
  await r.getByRole('button', { name: '코멘트 등록', exact: true }).click();
  await r
    .getByText('댓글은 저장됐지만 목록을 갱신하지 못했어요.', { exact: false })
    .waitFor();
  assert.equal(await r.getByLabel('코멘트', { exact: true }).inputValue(), '');
  await r.unroute('**' + commentsPath);
  assert.equal(
    (await request(reviewer, 'document', commentsPath)).items.filter(
      (c) => c.body === '한 번만 등록',
    ).length,
    1,
  );
  console.log(
    'PASS acknowledged comment resets composer even when reload fails',
  );
  // Response loss after commit: keep input and lock resubmission until read reconciliation.
  await r.route('**' + commentsPath, async (route) => {
    if (route.request().method() === 'POST') {
      await route.fetch();
      return route.abort('failed');
    }
    return route.continue();
  });
  await r.getByLabel('코멘트', { exact: true }).fill('응답 유실 코멘트');
  await r.getByRole('button', { name: '코멘트 등록', exact: true }).click();
  await r
    .getByRole('button', { name: '등록 여부 확인', exact: true })
    .waitFor();
  assert.equal(
    await r
      .getByRole('button', { name: '코멘트 등록', exact: true })
      .isDisabled(),
    true,
  );
  await r.unroute('**' + commentsPath);
  await r.getByRole('button', { name: '등록 여부 확인', exact: true }).click();
  await r
    .getByRole('button', { name: '등록 여부 확인', exact: true })
    .waitFor({ state: 'hidden' });
  assert.equal(await r.getByLabel('코멘트', { exact: true }).inputValue(), '');
  assert.equal(
    (await request(reviewer, 'document', commentsPath)).items.filter(
      (c) => c.body === '응답 유실 코멘트',
    ).length,
    1,
  );
  console.log(
    'PASS lost POST response prevents repeat submit and reconciles saved comment',
  );
  await request(admin, 'identity', `/spaces/${space.id}`, 'DELETE', {
    confirmName: '회귀 스페이스',
  });
  await p.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await p
    .getByText('스페이스 접근 상태가 변경됐어요.', { exact: false })
    .waitFor();
  const download = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: '초안 내려받기', exact: true }).click(),
  ]);
  assert.equal(download[0].suggestedFilename(), 'paperbird-unsaved-draft.json');
  const exported = JSON.parse(await readFile(await download[0].path(), 'utf8'));
  assert.equal(exported.title, '보관할 미저장 초안');
  assert.deepEqual(errors, []);
  console.log(
    'PASS removed space retains recoverable draft; no runtime errors',
  );
} finally {
  await browser.close();
}
