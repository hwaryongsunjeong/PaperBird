'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { accountSchema } from '@paperbird/schemas';
import { Button } from './UI';
import { request } from './client';
import * as css from './accounts.css';
const titles = {
  login: '로그인',
  signup: '워크스페이스 만들기',
  accept: '초대 수락',
};
export function FormError({ message }: { message: string }) {
  return message ? (
    <p className={css.error} role="alert">
      {message}
    </p>
  ) : null;
}
export function loginDestination(next: string | null, origin: string) {
  if (next) {
    try {
      const url = new URL(next, origin);
      if (url.origin === origin && url.pathname.startsWith('/app/'))
        return url.pathname + url.search + url.hash;
    } catch {
      /* 잘못된 복귀 주소는 홈으로 보낸다. */
    }
  }
  return '/app/home';
}
export default function AccountForm({ mode }: { mode: keyof typeof titles }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const input = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await request(
        '/auth/' + mode,
        accountSchema,
        'POST',
        mode === 'accept' ? { ...input, token: location.hash.slice(1) } : input,
      );
      location.replace(
        mode === 'accept'
          ? '/login'
          : loginDestination(
              new URLSearchParams(location.search).get('next'),
              location.origin,
            ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : '다시 시도하세요.');
      setBusy(false);
    }
  }
  return (
    <main className={css.center}>
      <form className={css.card} onSubmit={submit}>
        <strong>PaperBird</strong>
        <h1>{titles[mode]}</h1>
        {mode === 'signup' && (
          <label>
            워크스페이스 이름
            <input name="workspace_name" required maxLength={100} />
          </label>
        )}
        {mode !== 'login' && (
          <label>
            이름
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
        )}
        <label>
          이메일
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          비밀번호
          <input
            type="password"
            name="password"
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            required
            minLength={8}
            maxLength={128}
          />
        </label>
        <FormError message={error} />
        <Button type="submit" disabled={busy} variant="primary">
          {titles[mode]}
        </Button>
        <Link href={mode === 'login' ? '/signup' : '/login'}>
          {mode === 'login' ? '새 워크스페이스 가입' : '로그인으로 이동'}
        </Link>
      </form>
    </main>
  );
}
