import { renderToStaticMarkup } from 'react-dom/server';
import { it, expect } from 'vitest';
import { FormError, loginDestination } from './AccountForms';
import { DeactivateButton } from './Administration';
import { loginLocation } from './Session';
it('로그인 실패 이유를 알림으로 표시한다', () => {
  expect(
    renderToStaticMarkup(
      <FormError message="이메일 또는 비밀번호를 확인하세요." />,
    ),
  ).toMatch(/role="alert".*이메일 또는 비밀번호/);
});
it('보호 화면 경로와 검색 인자를 로그인 복귀 주소에 담는다', () => {
  const path = '/app/documents/abc#section';
  expect(
    new URL(loginLocation(path), 'http://localhost').searchParams.get('next'),
  ).toBe(path);
});
it('마지막 관리자의 비활성화 버튼을 잠그고 이유를 표시한다', () => {
  const user = {
    id: 'a',
    name: '관리자',
    email: 'a@example.com',
    role: 'admin',
    status: 'active',
    workspace_id: 'w',
    team_id: null,
  } as const;
  const html = renderToStaticMarkup(
    <DeactivateButton user={user} users={[user]} run={() => {}} />,
  );
  expect(html).toContain('disabled');
  expect(html).toContain('마지막 관리자');
});

it('로그인 복귀 주소는 같은 출처의 앱 경로로 제한한다', () => {
  const origin = 'https://paperbird.example';
  expect(loginDestination('/app/recent?q=1#top', origin)).toBe(
    '/app/recent?q=1#top',
  );
  for (const path of [
    null,
    '/admin',
    '//external.example/app/mine',
    '/app/../login',
    'https://[',
  ])
    expect(loginDestination(path, origin)).toBe('/app/home');
});
