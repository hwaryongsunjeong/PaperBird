'use client';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, Mail, CheckCircle2, Copy } from 'lucide-react';
import { Onboarding } from '@/app/(onboarding)/onboarding/Onboarding';
import { useSession } from '@/features/auth/api/session';
import { api, type Account } from '@/lib/api/client';
import { apiKey } from '@/lib/api/query-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/common/FormField';

type Setup = {
  state: 'required' | 'invited' | 'complete';
  canInvite: boolean;
  pendingEmail?: string;
  expiresAt?: string;
};
function useSetup(
  account: Account | undefined,
  companyId: string | undefined,
  enabled = true,
) {
  const path = '/companies/' + companyId + '/administrator-setup';
  return useQuery({
    queryKey: apiKey(account?.user?.id ?? '', 'identity', path),
    queryFn: ({ signal }) => api<Setup>('identity', path, { signal }),
    enabled: enabled && !!account?.user && !!companyId,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
export function AdministratorSetupNotice({ account }: { account: Account }) {
  const company = account.companies?.find((c) => c.role === 'executive');
  const query = useSetup(account, company?.id);
  if (!company || !query.data?.canInvite || query.data.state === 'complete')
    return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e9d7de] bg-[#fdf7f9] p-5">
      <div>
        <strong className="text-sm text-[#7a1f2e]">
          {query.data.state === 'invited'
            ? '관리자 초대 수락을 기다리고 있어요'
            : '회사 관리자를 등록해 주세요'}
        </strong>
        <p className="mt-2 text-xs text-muted-foreground">
          {query.data.state === 'invited'
            ? '관리자가 초대를 수락한 뒤 스페이스를 만들고 임원님을 참여자로 초대할 수 있어요.'
            : '별도 관리자 계정을 먼저 등록해 주세요. 관리자가 스페이스를 만들고 임원님을 참여자로 초대할 수 있어요.'}
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href={'/onboarding/administrator?company=' + company.id}>
          관리자 등록 확인
        </Link>
      </Button>
    </div>
  );
}
export function AdministratorSetup() {
  const session = useSession();
  const account = session.account;
  const requested = useSearchParams().get('company');
  const company = requested
    ? account?.companies?.find((c) => c.id === requested)
    : account?.companies?.[0];
  return (
    <AdministratorSetupForm
      key={(account?.user?.id ?? 'anonymous') + ':' + (company?.id ?? '')}
      session={session}
      company={company}
    />
  );
}
function AdministratorSetupForm({
  session,
  company,
}: {
  session: ReturnType<typeof useSession>;
  company: NonNullable<Account['companies']>[number] | undefined;
}) {
  const account = session.account;
  const query = useSetup(account, company?.id);
  const [email, setEmail] = useState('');
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [notice, setNotice] = useState('');
  const linkInput = useRef<HTMLInputElement>(null);
  const complete = query.data?.state === 'complete';
  const existingAdmin = company?.role === 'admin';
  return (
    <Onboarding
      caption={
        <>
          문서 업무와
          <br />
          회사 관리를 나눠요
        </>
      }
      detail="임원은 문서 업무를, 관리자는 구성원과 스페이스 운영을 담당해요."
      title={
        existingAdmin ? '관리자 계정 추가하기' : '관리자 계정을 등록하세요'
      }
      description="관리자로 일할 분의 이메일로 초대 링크를 만들어요. 비밀번호는 초대받은 분이 직접 설정해요."
    >
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#eadce1] bg-[#fcf7f9] p-5 text-sm leading-7">
        <ShieldCheck className="mt-1 size-5 shrink-0 text-primary" />
        <div>
          <strong className="block text-sm leading-6">
            {company?.name ?? '회사'} ·{' '}
            {existingAdmin ? '관리자 계정 추가' : '최초 관리자 지정'}
          </strong>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            회사를 만든 계정은 임원이에요. 최초 관리자 지정 후 계정·역할·정책
            관리는 관리자가 담당해요. 관리자에게 일반 문서 본문 열람 권한은
            부여되지 않아요.
          </p>
        </div>
      </div>
      {(!account || query.isPending) && !session.error && company && (
        <p role="status">관리자 등록 상태를 확인하고 있어요.</p>
      )}
      {(session.error || query.error) && (
        <div role="alert" className="mb-5 space-y-3 text-sm">
          <p>{session.error?.message || query.error?.message}</p>
          <Button
            variant="outline"
            onClick={() => {
              void session.refetch();
              void query.refetch();
            }}
          >
            다시 확인
          </Button>
        </div>
      )}
      {account && !company && (
        <p role="alert">
          등록할 회사를 찾지 못했어요. 회사에 소속된 계정으로 로그인해 주세요.
        </p>
      )}
      {complete && !existingAdmin ? (
        <div className="space-y-4 rounded-2xl border p-6 text-sm leading-7">
          <CheckCircle2 className="size-8 text-green-700" />
          <h2 className="font-bold">관리자 등록을 마쳤어요</h2>
          <p>
            이후 계정과 스페이스 관리는 관리자에게 요청해 주세요. 임원 계정은
            참여한 스페이스에서 문서 업무를 시작할 수 있어요.
          </p>
          <Button asChild>
            <Link href="/">홈으로 이동</Link>
          </Button>
        </div>
      ) : query.data && !query.data.canInvite ? (
        <p role="status" className="text-sm leading-7">
          최초 관리자 지정은 회사를 만든 임원이 진행해요. 등록 이후 관리자
          추가는 기존 관리자에게 요청해 주세요.
        </p>
      ) : (
        query.data?.canInvite && (
          <>
            {query.data.state === 'invited' && (
              <div className="mb-5 rounded-xl bg-muted p-4 text-sm leading-7">
                <strong className="block break-all text-sm leading-6">
                  {query.data.pendingEmail}
                </strong>
                <p>
                  초대 수락을 기다리고 있어요.{' '}
                  {query.data.expiresAt &&
                    `만료: ${new Date(query.data.expiresAt).toLocaleDateString('ko-KR')}`}
                </p>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">
                  이전 초대 링크는 다시 볼 수 없어요. 링크를 잃어버렸다면
                  아래에서 같은 이메일을 입력하고 기존 초대 폐기에 동의해 새
                  링크를 만들어 주세요. 새 링크를 만들면 이전 링크는 사용할 수
                  없어요.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3"
                  onClick={() => void query.refetch()}
                >
                  등록 상태 새로고침
                </Button>
              </div>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (busy || !account || !company) return;
                setBusy(true);
                setError('');
                setNotice('');
                setLink('');
                try {
                  const result = await api<{ token: string }>(
                    'identity',
                    '/companies/' + company.id + '/invites',
                    {
                      method: 'POST',
                      csrf: account.csrfToken,
                      body: {
                        email,
                        role: 'admin',
                        ...(query.data?.state === 'invited'
                          ? { replacePending: replace }
                          : {}),
                      },
                    },
                  );
                  setLink(window.location.origin + '/invite/' + result.token);
                  setReplace(false);
                  await query.refetch();
                } catch (e) {
                  setError(
                    e instanceof Error
                      ? e.message
                      : '초대 링크를 만들지 못했어요.',
                  );
                  await query.refetch();
                } finally {
                  setBusy(false);
                }
              }}
              className="space-y-5"
            >
              <FormField id="administrator-email" label="관리자 이메일">
                <Input
                  id="administrator-email"
                  name="administratorEmail"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={busy}
                  value={email}
                  placeholder="admin@company.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>
              {query.data.state === 'invited' && (
                <label className="flex items-start gap-3 text-xs leading-6">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 accent-[#7a1f2e]"
                    checked={replace}
                    onChange={(e) => setReplace(e.target.checked)}
                    required
                    disabled={busy}
                  />
                  기존 초대 링크를 폐기하고 새 초대로 재지정할게요.
                </label>
              )}
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={busy || (query.data.state === 'invited' && !replace)}
              >
                <Mail size={16} />
                {busy
                  ? '초대 만드는 중…'
                  : query.data.state === 'invited'
                    ? '기존 초대 폐기 후 새 링크 만들기'
                    : '관리자 초대 링크 만들기'}
              </Button>
            </form>
            {link && (
              <section className="mt-6 space-y-3 rounded-2xl border border-[#e9d7de] bg-[#fdf7f9] p-5">
                <h2 className="text-sm font-bold">초대 링크가 준비됐어요</h2>
                <p className="text-xs leading-6 text-muted-foreground">
                  이메일은 자동 발송되지 않아요. 아래 링크를 관리자에게 직접
                  전달해 주세요. 링크는 7일 동안 유효해요. 화면을 떠나거나
                  새로고침하면 이 링크를 다시 볼 수 없으니 지금 복사해 주세요.
                </p>
                <Input
                  aria-label="관리자 초대 링크"
                  ref={linkInput}
                  value={link}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      setNotice('링크를 복사했어요.');
                    } catch {
                      linkInput.current?.focus();
                      linkInput.current?.select();
                      setNotice('링크를 선택했어요. 직접 복사해 주세요.');
                    }
                  }}
                >
                  <Copy size={15} />
                  링크 복사
                </Button>
                {notice && (
                  <p role="status" className="text-xs">
                    {notice}
                  </p>
                )}
              </section>
            )}
          </>
        )
      )}
      {!complete && (
        <p className="mt-6 text-center text-sm">
          <Link
            href="/"
            className="text-muted-foreground underline underline-offset-4"
          >
            홈에서 나중에 이어하기
          </Link>
        </p>
      )}
    </Onboarding>
  );
}
