'use client';
import { useSignupDraft } from '@/features/auth/model/SignupDraftProvider';
import { useSession } from '@/features/auth/api/session';
import { api, type Account } from '@/lib/api/client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Onboarding } from '../Onboarding';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthLeaveDialog } from '@/features/auth/components/AuthControls';

export default function Page() {
  const router = useRouter();
  const signup = useSignupDraft();
  const session = useSession(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [leave, setLeave] = useState(false);
  const [saveError, setSaveError] = useState('');
  return (
    <Onboarding
      company
      onBrandClick={(event) => {
        if (dirty) {
          event.preventDefault();
          setLeave(true);
        }
      }}
      caption={
        <>
          회사를 만들면
          <br />
          임원으로 시작해요
        </>
      }
      detail="별도의 관리자 계정을 지정해 회사 운영을 맡길 수 있어요."
      title="회사 만들기"
      description="우리 팀이 함께 쓸 회사 공간을 만들어요."
    >
      <form
        method="post"
        noValidate
        onChange={() => setDirty(true)}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !signup.draft) return;
          const data = new FormData(e.currentTarget);
          const name = String(data.get('company')).trim();
          const field = e.currentTarget.elements.namedItem(
            'company',
          ) as HTMLInputElement;
          setSaveError('');
          if (!name) {
            setError('회사 이름을 입력해 주세요.');
            field.focus();
            return;
          }
          setBusy(true);
          try {
            const current = await api<Account>('identity', '/auth/me');
            const created = await api<{ companyId: string }>(
              'identity',
              '/auth/signup',
              {
                method: 'POST',
                csrf: current.csrfToken,
                body: { ...signup.draft, companyName: name },
              },
            );
            signup.setDraft(null);
            await session.refresh();
            router.push(
              '/onboarding/administrator?company=' + created.companyId,
            );
          } catch (error) {
            setSaveError(
              error instanceof Error
                ? error.message
                : '회사를 만들지 못했어요.',
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <FormField id="company" label="회사 이름" error={error}>
          <Input
            id="company"
            name="company"
            required
            placeholder="라온게임즈"
            autoComplete="organization"
            onChange={() => setError('')}
            onBlur={(e) =>
              setError(
                e.target.value.trim() ? '' : '회사 이름을 입력해 주세요.',
              )
            }
            aria-invalid={!!error}
            aria-describedby={error ? 'company-message' : undefined}
          />
        </FormField>
        <p className="pb-company-page-notice">
          회사를 만든 계정은 임원으로 등록돼요. 다음 화면에서 회사 운영을 맡길
          최초 관리자를 지정해 주세요.
        </p>
        {!signup.draft && (
          <p role="alert">
            가입 정보를 다시 입력해 주세요. 비밀번호는 새로고침 후 보관되지
            않아요. <Link href="/signup">회원가입으로</Link>
          </p>
        )}
        {saveError && (
          <p className="authFormError" role="alert">
            {saveError}
          </p>
        )}
        <Button type="submit" disabled={busy || !signup.draft}>
          {busy ? '회사 만드는 중…' : '회사 만들기'}
        </Button>
      </form>
      <AuthLeaveDialog
        open={leave}
        onOpenChange={setLeave}
        onLeave={() => router.push('/')}
      />
    </Onboarding>
  );
}
