'use client';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { CircleAlert, Check } from 'lucide-react';
import { Brand, Layout, Right, Panel } from './AuthLayout';
import { TextLink } from './TextLink';
import { Button } from './Button';
import { Input } from './Input';
import { FormField } from './FormField';

const subscribe = () => () => {};
export function AccountFlow({
  kind,
  token,
}: {
  kind: 'forgot' | 'reset' | 'invite';
  token?: string;
}) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const invite = kind === 'invite',
    reset = kind === 'reset',
    expired = kind !== 'forgot' && (!token || token === 'expired');
  const [done, D] = useState(false),
    [error, E] = useState('');
  const [password, setPassword] = useState(''),
    [confirm, setConfirm] = useState('');
  const router = useRouter();
  const title = invite
    ? expired
      ? '초대 링크가 만료됐어요'
      : '스페이스에 초대받았어요'
    : reset
      ? expired
        ? '재설정 링크가 만료됐어요'
        : '새 비밀번호 정하기'
      : '비밀번호를 잊으셨나요?';
  return (
    <Layout>
      <Panel>
        <h2>
          {invite ? '초대장이' : reset ? '새 비밀번호로' : '비밀번호는'}
          <br />
          {invite
            ? expired
              ? '만료됐어요'
              : '도착했어요'
            : reset
              ? '다시 시작해요'
              : '다시 정하면 돼요'}
        </h2>
        <p>
          {invite
            ? '팀과 함께 보고서를 작성해요.'
            : '회사 이메일로 계정을 확인해요.'}
        </p>
      </Panel>
      <Right>
        <div className="pb-components-account-flow-content">
          <Brand />
          {expired && <CircleAlert className="expired-icon" />}
          <h1>{title}</h1>
          {invite && (
            <p>
              {expired
                ? '이 링크로는 더 이상 참여할 수 없어요. 스페이스 관리자에게 초대를 다시 보내 달라고 요청해 주세요.'
                : '아래 정보를 확인하고 팀에 참여해 주세요.'}
            </p>
          )}
          {invite && (
            <div className="notice">
              <b>라온게임즈 · 테트리스RPG</b>
              <p>이승열님이 직원으로 초대했어요</p>
            </div>
          )}
          {expired ? (
            invite ? (
              <div className="grid gap-3 my-4">
                <Button disabled={done} onClick={() => D(true)}>
                  관리자에게 재초대 요청하기
                </Button>
                {done && (
                  <p role="status">재초대 요청을 미리보기에서 확인했어요.</p>
                )}
              </div>
            ) : (
              <p>새 비밀번호 재설정 링크를 요청해 주세요.</p>
            )
          ) : done ? (
            <p className="notice" role="status">
              {reset
                ? '새 비밀번호 입력을 확인했어요.'
                : '등록된 이메일이라면 재설정 안내를 받을 수 있어요.'}
            </p>
          ) : (
            <>
              <p>
                {invite
                  ? ''
                  : reset
                    ? '이전에 쓰던 비밀번호와 다른 비밀번호를 입력해 주세요.'
                    : '가입할 때 사용한 회사 이메일을 입력해 주세요.'}
              </p>
              <form
                method="post"
                onSubmit={(e) => {
                  e.preventDefault();
                  const values = new FormData(e.currentTarget);
                  if (
                    reset &&
                    values.get('password') !== values.get('confirm')
                  ) {
                    E('비밀번호가 일치하지 않아요.');
                    return;
                  }
                  if (invite) {
                    router.push('/');
                    return;
                  }
                  e.currentTarget.reset();
                  D(true);
                  E('');
                }}
              >
                {!reset && (
                  <FormField id="email" label="이메일">
                    <Input
                      id="email"
                      required
                      type="email"
                      autoComplete="email"
                      placeholder="name@company.com"
                    />
                  </FormField>
                )}
                {invite && (
                  <FormField id="name" label="이름">
                    <Input id="name" required autoComplete="name" />
                  </FormField>
                )}
                {(reset || invite) && (
                  <FormField
                    id="password"
                    label={reset ? '새 비밀번호' : '비밀번호'}
                  >
                    <Input
                      id="password"
                      name="password"
                      placeholder="8자 이상"
                      onChange={(e) => setPassword(e.target.value)}
                      type="password"
                      disabled={!ready}
                      required
                      autoComplete="new-password"
                      pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}"
                    />
                  </FormField>
                )}
                {reset && (
                  <FormField
                    id="confirm"
                    label="새 비밀번호 확인"
                    error={error}
                  >
                    <Input
                      id="confirm"
                      name="confirm"
                      placeholder="한 번 더 입력"
                      onChange={(e) => setConfirm(e.target.value)}
                      type="password"
                      disabled={!ready}
                      required
                      autoComplete="new-password"
                      aria-invalid={!!error}
                      aria-describedby={error ? 'confirm-message' : undefined}
                    />
                  </FormField>
                )}
                {reset && (
                  <ul className="passwordRules">
                    {[
                      ['8자 이상', password.length >= 8],
                      [
                        '영문과 숫자를 함께 사용',
                        /[A-Za-z]/.test(password) && /\d/.test(password),
                      ],
                      [
                        '두 비밀번호가 같아요',
                        !!password && password === confirm,
                      ],
                    ].map(([label, ok]) => (
                      <li key={String(label)} data-met={ok}>
                        <Check size={14} />
                        {label}
                      </li>
                    ))}
                  </ul>
                )}
                {invite && (
                  <label>
                    <input type="checkbox" required /> 이용약관과 개인정보
                    처리방침에 동의해요.
                  </label>
                )}
                <Button disabled={!ready}>
                  {invite
                    ? '참여하기'
                    : reset
                      ? '비밀번호 변경'
                      : '재설정 링크 보내기'}
                </Button>
              </form>
            </>
          )}
          <footer>
            <TextLink href={expired && reset ? '/forgot-password' : '/login'}>
              {expired && reset ? '재설정 링크 요청' : '로그인으로'}
            </TextLink>
          </footer>
        </div>
      </Right>
    </Layout>
  );
}
