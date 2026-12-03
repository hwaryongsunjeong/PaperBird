'use client';
import { useSignupDraft } from '@/features/auth/model/SignupDraftProvider';
import { useSession } from '@/features/auth/api/session';
import { ApiError } from '@/lib/api/client';
import { registerCompany } from '@/features/auth/api/companySignup';
import { useEmailVerification } from '@/features/auth/model/useEmailVerification';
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
  const verification = useEmailVerification(signup.draft?.email ?? '');
  const matchingProof =
    verification.proof?.challengeId === signup.draft?.emailVerificationId;
  const canSubmit =
    matchingProof &&
    (verification.verified || verification.proof?.state === 'consumed');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [leave, setLeave] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [duplicateEmail, setDuplicateEmail] = useState(false);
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
          if (busy || duplicateEmail || !signup.draft || !canSubmit) return;
          const data = new FormData(e.currentTarget);
          const name = String(data.get('company')).trim();
          const field = e.currentTarget.elements.namedItem(
            'company',
          ) as HTMLInputElement;
          setSaveError('');
          setDuplicateEmail(false);
          if (!name) {
            setError('회사 이름을 입력해 주세요.');
            field.focus();
            return;
          }
          setBusy(true);
          try {
            const created = await registerCompany(signup.draft, name);
            setDirty(false);
            signup.setDraft(null);
            // Registration already succeeded. A failed session read must not
            // strand the user on a disabled form or trigger another signup.
            await session.refresh().catch(() => undefined);
            router.push(
              '/onboarding/administrator?company=' + created.companyId,
            );
          } catch (error) {
            setDuplicateEmail(
              error instanceof ApiError && error.code === 'ALREADY_EXISTS',
            );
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
            placeholder="회사 이름을 입력해 주세요"
            maxLength={120}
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
        {!signup.draft && (
          <p role="alert">
            가입 정보를 다시 입력해 주세요. 비밀번호는 새로고침 후 보관되지
            않아요. <Link href="/signup">회원가입으로</Link>
          </p>
        )}
        {signup.draft && !canSubmit && (
          <p role="status" className="text-sm text-muted-foreground">
            {verification.error ||
              '유효한 이메일 인증을 확인해야 회사를 만들 수 있어요.'}{' '}
            <Link href="/signup" onClick={() => signup.setDraft(null)}>
              이메일 다시 인증하기
            </Link>{' '}
            <button
              type="button"
              disabled={verification.busy}
              onClick={() => void verification.action('status')}
            >
              상태 다시 확인
            </button>
          </p>
        )}
        {saveError && (
          <p className="authFormError" role="alert">
            {saveError}
          </p>
        )}
        {duplicateEmail && (
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href="/login" onClick={() => signup.setDraft(null)}>
                기존 계정으로 로그인
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/signup" onClick={() => signup.setDraft(null)}>
                이메일 수정하기
              </Link>
            </Button>
          </div>
        )}
        <Button
          type="submit"
          disabled={busy || duplicateEmail || !signup.draft || !canSubmit}
        >
          {busy
            ? '회사 만드는 중…'
            : verification.proof?.state === 'consumed'
              ? '가입 결과 확인'
              : '회사 만들기'}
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
