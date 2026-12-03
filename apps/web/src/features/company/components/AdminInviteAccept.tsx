'use client';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Mail } from 'lucide-react';
import { useSession } from '@/features/auth/api/session';
import { api } from '@/lib/api/client';
import { Layout, Panel, Right } from '@/components/common/AuthLayout';
import { AuthBrand } from '@/features/auth/components/AuthControls';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/common/FormField';
import '@/styles/company-management.css';
type Invite = {
  companyId: string;
  company: string;
  email: string;
  existingAccount: boolean;
  state: string;
};
export function AdminInviteAccept() {
  const { token } = useParams<{ token: string }>(),
    session = useSession(),
    router = useRouter();
  const query = useQuery({
    queryKey: ['admin-invite', token],
    queryFn: () => api<Invite>('identity', '/admin-invitations/' + token),
    retry: false,
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const invite = query.data,
    matching = session.account?.user?.email === invite?.email;
  const login = '/login?adminInvite=' + encodeURIComponent(token);
  return (
    <Layout>
      <Panel>
        <h2>
          회사를 함께
          <br />
          운영할 당신을 초대해요.
        </h2>
        <p>관리자 계정으로 팀과 스페이스를 준비하세요.</p>
      </Panel>
      <Right>
        <section className="companyAccept">
          <AuthBrand />
          <span className="companyRoundIcon">
            <ShieldCheck size={25} />
          </span>
          <h1>
            {invite?.company ?? '회사'}
            <br />
            관리자 초대
          </h1>
          {query.isPending ? (
            <p role="status">초대를 확인하고 있어요.</p>
          ) : query.error ? (
            <p role="alert">{query.error.message}</p>
          ) : (
            invite && (
              <>
                <p className="companyInviteEmail">
                  <Mail size={16} />
                  {invite.email}
                </p>
                {invite.state !== 'pending' ? (
                  <div className="companyEmpty">
                    <p>
                      {invite.state === 'accepted'
                        ? '관리자 등록이 완료된 초대예요.'
                        : invite.state === 'revoked'
                          ? '취소된 초대예요.'
                          : '초대가 만료됐어요. 대표에게 새 초대를 요청해 주세요.'}
                    </p>
                    <Button asChild>
                      <Link href="/login">로그인</Link>
                    </Button>
                  </div>
                ) : !session.account ? (
                  <p role="status">계정 확인 중…</p>
                ) : session.account.user && !matching ? (
                  <div className="companyEmpty">
                    <p>현재 다른 계정으로 로그인되어 있어요.</p>
                    <Button
                      disabled={busy}
                      onClick={async () => {
                        if (busy) return;
                        setBusy(true);
                        setError('');
                        try {
                          await api('identity', '/auth/logout', {
                            method: 'POST',
                            csrf: session.account!.csrfToken,
                          });
                          await session.refresh();
                          if (invite.existingAccount) router.push(login);
                        } catch (error) {
                          setError(
                            error instanceof Error
                              ? error.message
                              : '로그아웃하지 못했어요. 다시 시도해 주세요.',
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {busy
                        ? '계정 변경 중…'
                        : invite.existingAccount
                          ? '로그아웃하고 계정 변경'
                          : '로그아웃하고 가입하기'}
                    </Button>
                  </div>
                ) : invite.existingAccount && !matching ? (
                  <Button asChild>
                    <Link href={login}>로그인하고 초대 수락</Link>
                  </Button>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (busy) return;
                      const form = e.currentTarget,
                        data = new FormData(form);
                      if (
                        !matching &&
                        data.get('password') !== data.get('confirm')
                      ) {
                        setError('비밀번호가 일치하지 않아요.');
                        return;
                      }
                      setBusy(true);
                      setError('');
                      try {
                        await api(
                          'identity',
                          '/admin-invitations/' + token + '/accept',
                          {
                            method: 'POST',
                            csrf: session.account!.csrfToken,
                            body: matching
                              ? {}
                              : {
                                  password: data.get('password'),
                                  passwordConfirmation: data.get('confirm'),
                                  agreements: {
                                    terms: '2026-12-03',
                                    privacy: '2026-12-03',
                                  },
                                },
                          },
                        );
                        form.reset();
                        await session.refresh().catch(() => undefined);
                        router.push(
                          '/companies/' + invite.companyId + '/employees',
                        );
                      } catch (error) {
                        setError(
                          error instanceof Error
                            ? error.message
                            : '등록하지 못했어요.',
                        );
                        void query.refetch();
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {!matching && (
                      <>
                        <FormField
                          id="admin-password"
                          label="비밀번호"
                          required
                        >
                          <Input
                            id="admin-password"
                            aria-label="비밀번호"
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            minLength={12}
                            maxLength={128}
                            placeholder="12자 이상, 영문과 숫자"
                            required
                            disabled={busy}
                          />
                        </FormField>
                        <FormField
                          id="admin-confirm"
                          label="비밀번호 확인"
                          required
                        >
                          <Input
                            id="admin-confirm"
                            aria-label="비밀번호 확인"
                            name="confirm"
                            type="password"
                            autoComplete="new-password"
                            required
                            disabled={busy}
                          />
                        </FormField>
                        <label className="companyAgreement">
                          <input type="checkbox" required disabled={busy} />
                          <span>
                            <Link href="/terms" target="_blank">
                              이용약관
                            </Link>{' '}
                            및{' '}
                            <Link href="/privacy" target="_blank">
                              개인정보 수집·이용
                            </Link>
                            에 동의합니다.
                          </span>
                        </label>
                      </>
                    )}
                    <Button disabled={busy}>
                      {busy
                        ? '등록 중…'
                        : matching
                          ? '초대 수락'
                          : '관리자 계정 만들기'}
                    </Button>
                  </form>
                )}
              </>
            )
          )}
          {error && (
            <p role="alert" className="companyError">
              {error} <Link href={login}>로그인으로 확인</Link>
            </p>
          )}
        </section>
      </Right>
    </Layout>
  );
}
