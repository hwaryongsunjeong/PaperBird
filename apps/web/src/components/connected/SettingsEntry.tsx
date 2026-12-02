'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, type Account as AccountData } from '@/lib/server-api/client';
import { Account } from '../workspace/Account';
import { ServerSettings } from './ServerSettings';
import { Button } from '../ui/button';

export function SettingsEntry({
  space,
  initialTab,
  preview = false,
}: {
  space?: string;
  initialTab?: string;
  preview?: boolean;
}) {
  const local =
    preview || (!!space && !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(space));
  const [account, setAccount] = useState<AccountData | null>(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (local) return;
    const abort = new AbortController();
    setError('');
    void api<AccountData>('identity', '/auth/me', { signal: abort.signal })
      .then(setAccount)
      .catch((e: Error) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [local, attempt]);
  if (local || (account && !account.user && !space))
    return <Account space={space} initialTab={initialTab} />;
  if (account?.user)
    return (
      <ServerSettings
        account={account}
        spaceId={space}
        initialTab={initialTab}
      />
    );
  return (
    <main className="mx-auto max-w-xl space-y-5 p-8">
      <h1 className="text-2xl font-bold">
        {space ? '스페이스 설정' : '내 프로필'}
      </h1>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Button onClick={() => retry((n) => n + 1)}>다시 연결</Button>
        </>
      ) : (
        <p role="status">
          {account
            ? '설정을 확인하려면 로그인해 주세요.'
            : '계정 정보를 불러오고 있어요.'}
        </p>
      )}
      <Link className="block text-primary underline" href="/workspace">
        워크스페이스로 이동
      </Link>
    </main>
  );
}
