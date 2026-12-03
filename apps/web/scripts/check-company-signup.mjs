// Local services only. Unique fixture accounts; credentials remain in memory.
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const origin = process.env.PB_UI_URL ?? 'http://localhost:3960';
const base = 'http://localhost:4010/v1';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const password = 'Pb!' + randomUUID(),
  suffix = randomUUID();
const companyName = '회사 가입 회귀 ' + suffix;
const existingEmail = `existing-${suffix}@example.test`;
const errors = [];
async function request(context, path, body) {
  const me = await (await context.request.get(base + '/auth/me')).json();
  return context.request.post(base + path, {
    headers: { Origin: origin, 'X-CSRF-Token': me.csrfToken },
    data: body,
  });
}
async function form(email) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + '/signup');
  await page.locator('[name=name]').fill('가입 확인');
  await page.locator('[name=email]').fill(email);
  await page.locator('[name=password]').fill(password);
  await page.locator('[name=confirm]').fill(password);
  await page.getByLabel('전체 동의', { exact: true }).check();
  await page.locator('button[type=submit]').click();
  await page.locator('[name=company]').fill(companyName);
  return { context, page };
}
try {
  const fixture = await browser.newContext();
  const first = await request(fixture, '/auth/signup', {
    email: existingEmail,
    password,
    name: '기존 계정',
    companyName,
  });
  assert.equal(first.status(), 201);
  const firstId = (await first.json()).companyId;
  const other = await browser.newContext();
  const second = await request(other, '/auth/signup', {
    email: `same-name-${suffix}@example.test`,
    password,
    name: '다른 계정',
    companyName,
  });
  assert.equal(
    second.status(),
    201,
    'company names are not unique across independent companies',
  );
  assert.notEqual((await second.json()).companyId, firstId);
  console.log(
    'PASS identical company name with another email creates an independent company',
  );

  const duplicate = await form(existingEmail),
    p = duplicate.page;
  let duplicatePosts = 0;
  p.on('request', (r) => {
    if (r.url() === base + '/auth/signup' && r.method() === 'POST')
      duplicatePosts++;
  });
  const response = p.waitForResponse(
    (r) => r.url() === base + '/auth/signup' && r.request().method() === 'POST',
  );
  await p.getByRole('button', { name: '회사 만들기', exact: true }).click();
  const conflict = await response;
  assert.equal(conflict.status(), 409);
  assert.equal((await conflict.json()).code, 'ALREADY_EXISTS');
  await p.locator('form [role="alert"]').waitFor();
  assert.match(
    await p.locator('form [role="alert"]').innerText(),
    /이메일.*이미 등록/,
  );
  assert.equal(
    await p.locator('[name=company]').getAttribute('placeholder'),
    '회사 이름을 입력해 주세요',
  );
  assert.equal(await p.locator('.pb-company-page-notice').count(), 0);
  assert.match(
    await p.locator('form [role="alert"]').innerText(),
    /로그인 후 홈.*관리자 등록/,
  );
  assert(
    await p
      .getByRole('button', { name: '회사 만들기', exact: true })
      .isDisabled(),
  );
  await p.locator('[name=company]').press('Enter');
  await p.locator('form').evaluate((form) => form.requestSubmit());
  await p.waitForTimeout(300);
  assert.equal(
    duplicatePosts,
    1,
    'duplicate confirmation must block repeated signup POSTs',
  );
  await p.getByRole('link', { name: '이메일 수정하기', exact: true }).click();
  await p.waitForURL('**/signup');
  assert.equal(await p.locator('[name=password]').inputValue(), '');
  assert.equal(await p.locator('[name=email]').inputValue(), existingEmail);
  console.log(
    'PASS duplicate email explains the correct field and allows editing without retaining passwords',
  );

  const legacy = await browser.newContext();
  const legacyPage = await legacy.newPage();
  legacyPage.setDefaultTimeout(15000);
  legacyPage.on('pageerror', (error) => errors.push(error.message));
  await legacyPage.goto(origin + '/workspace');
  await legacyPage
    .getByRole('button', { name: '새 회사 만들기', exact: true })
    .click();
  await legacyPage.locator('[name=name]').fill('기존 가입 폼');
  await legacyPage.locator('[name=companyName]').fill(companyName);
  await legacyPage.locator('[name=email]').fill(existingEmail);
  await legacyPage.locator('[name=password]').fill(password);
  let legacyPosts = 0;
  legacyPage.on('request', (r) => {
    if (r.url() === base + '/auth/signup' && r.method() === 'POST')
      legacyPosts++;
  });
  await legacyPage
    .getByRole('button', { name: '회사 만들기', exact: true })
    .click();
  await legacyPage
    .getByText(/^회원가입에 사용한 이메일이 이미 등록되어 있어요/)
    .waitFor();
  assert(
    await legacyPage
      .getByRole('button', { name: '회사 만들기', exact: true })
      .isDisabled(),
  );
  await legacyPage.locator('[name=companyName]').press('Enter');
  await legacyPage.locator('form').evaluate((form) => form.requestSubmit());
  await legacyPage.waitForTimeout(300);
  assert.equal(legacyPosts, 1);
  await legacyPage
    .locator('[name=email]')
    .fill(`edited-${suffix}@example.test`);
  assert(
    await legacyPage
      .getByRole('button', { name: '회사 만들기', exact: true })
      .isEnabled(),
  );
  await legacyPage
    .getByRole('button', { name: '기존 계정으로 로그인', exact: true })
    .click();
  assert(
    await legacyPage
      .getByRole('button', { name: '로그인', exact: true })
      .isEnabled(),
  );
  console.log(
    'PASS legacy signup blocks duplicate repeats and allows email editing or login',
  );

  const recovery = await form(`recover-${suffix}@example.test`);
  let posts = 0;
  await recovery.page.route('**/v1/auth/signup', async (route) => {
    posts++;
    const result = await route.fetch();
    assert.equal(result.status(), 201);
    await route.fulfill({
      response: result,
      status: 502,
      json: { code: 'UPSTREAM_RESPONSE_LOST', message: '응답 전달 실패' },
    });
  });
  await recovery.page
    .getByRole('button', { name: '회사 만들기', exact: true })
    .click();
  await recovery.page
    .getByRole('heading', { name: '관리자 계정을 등록하세요', exact: true })
    .waitFor();
  assert.equal(posts, 1);
  const recovered = await (
    await recovery.context.request.get(base + '/auth/me')
  ).json();
  assert.equal(recovered.companies.length, 1);
  assert.equal(recovered.companies[0].role, 'executive');
  console.log(
    'PASS committed signup with failed response resumes authenticated founder onboarding without a second POST',
  );

  const sessionFailure = await form(`session-${suffix}@example.test`);
  let remainingFailures = 0,
    failedReads = 0;
  await sessionFailure.page.route('**/v1/auth/me', async (route) => {
    if (remainingFailures > 0) {
      remainingFailures--;
      failedReads++;
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'TEMPORARY_UNAVAILABLE',
          message: '재조회 실패',
        }),
      });
    } else await route.continue();
  });
  await sessionFailure.page.route('**/v1/auth/signup', async (route) => {
    const result = await route.fetch();
    assert.equal(result.status(), 201);
    remainingFailures = 2;
    await route.fulfill({ response: result });
  });
  await sessionFailure.page
    .getByRole('button', { name: '회사 만들기', exact: true })
    .click();
  await sessionFailure.page.waitForURL('**/onboarding/administrator?company=*');
  assert.equal(failedReads, 2);
  await sessionFailure.page
    .getByRole('textbox', { name: '관리자 이메일', exact: true })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    'PASS signup success survives session refresh failure; no page errors',
  );
} finally {
  await browser.close();
}
