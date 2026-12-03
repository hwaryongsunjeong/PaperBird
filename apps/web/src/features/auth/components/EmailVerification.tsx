'use client';
import Link from 'next/link';
import { CheckCircle2, Mail, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { emailError } from './AuthControls';
import type { useEmailVerification } from '../model/useEmailVerification';

export function EmailVerification({
  email,
  verification: v,
}: {
  email: string;
  verification: ReturnType<typeof useEmailVerification>;
}) {
  return (
    <section
      aria-label="이메일 인증"
      className="mt-2 grid gap-3 rounded-xl border border-border bg-muted/30 p-4 text-sm"
    >
      {v.verified ? (
        <p
          role="status"
          className="flex items-center gap-2 font-medium text-emerald-700"
        >
          <CheckCircle2 size={18} className="shrink-0" />
          이메일 인증 완료
        </p>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={
              v.busy || !!emailError(email) || v.cooldown > 0 || v.duplicate
            }
            onClick={() => void v.action('request')}
          >
            <Mail size={16} />
            {v.busy
              ? '확인 중…'
              : v.cooldown
                ? `재발송 ${v.cooldown}초 후`
                : v.proof
                  ? '인증번호 다시 받기'
                  : '인증번호 받기'}
          </Button>
          {v.proof?.state === 'pending' && (
            <>
              <label htmlFor="verification-code" className="font-medium">
                인증번호
              </label>
              <div className="flex min-w-0 gap-2">
                <Input
                  id="verification-code"
                  name="verificationCode"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="6자리 인증번호"
                  value={v.code}
                  disabled={v.busy}
                  onChange={(e) => v.setCode(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (v.code.length === 6 && v.seconds > 0)
                        void v.action('verify');
                    }
                  }}
                />
                <Button
                  type="button"
                  className="shrink-0"
                  disabled={v.busy || v.code.length !== 6 || v.seconds <= 0}
                  onClick={() => void v.action('verify')}
                >
                  인증 확인
                </Button>
              </div>
              <p className="text-muted-foreground">
                {v.seconds > 0
                  ? `남은 시간 ${Math.floor(v.seconds / 60)}:${String(v.seconds % 60).padStart(2, '0')}`
                  : '인증번호가 만료됐어요. 새 번호를 받아 주세요.'}
              </p>
            </>
          )}
          {v.proof?.delivery === 'local' && (
            <p className="text-muted-foreground">
              개발용 메일함으로 전송했어요. 실제 이메일로 발송되지 않습니다.{' '}
              <a
                className="font-medium underline"
                href="http://127.0.0.1:4030"
                target="_blank"
                rel="noreferrer"
              >
                개발용 메일함 열기
              </a>
            </p>
          )}
          {v.proof?.delivery === 'smtp' && v.proof.state === 'pending' && (
            <p className="text-muted-foreground">
              받은 편지함과 스팸함에서 인증번호를 확인해 주세요.
            </p>
          )}
          {!v.proof && (
            <p className="text-muted-foreground">
              이메일을 인증하면 다음 단계로 이동할 수 있어요.
            </p>
          )}
        </>
      )}
      {v.error && (
        <p role="alert" className="text-destructive">
          {v.error}
        </p>
      )}
      {v.duplicate ? (
        <Link href="/login" className="font-medium underline">
          기존 계정으로 로그인
        </Link>
      ) : (
        <button
          type="button"
          className="flex items-center gap-1 justify-self-start text-xs text-muted-foreground"
          disabled={v.busy}
          onClick={() => void v.action('status')}
        >
          <RotateCw size={12} />
          인증 상태 다시 확인
        </button>
      )}
    </section>
  );
}
