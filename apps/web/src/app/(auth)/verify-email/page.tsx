'use client';
import { AccountSteps } from '@/components/AccountSteps';
import { Button } from '@/components/Button';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Layout, Panel, Right } from '@/components/AuthLayout';
import { AuthBrand, AuthToast } from '@/components/AuthControls';
import { useSignupPreview } from '@/components/authPreview';
import { TextLink } from '@/components/TextLink';

export default function Page() {
  const [seconds, setSeconds] = useState(60);
  const [reminder, setReminder] = useState(0);
  const draft = useSignupPreview();
  useEffect(() => {
    const timer = window.setInterval(
      () => setSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, []);
  const router = useRouter();
  return (
    <Layout>
      <Panel className="pb-verify-email-page-art">
        <h2>
          메일 한 통이면
          <br />
          인증 끝이에요
        </h2>
        <p>받은 편지함에서 인증 링크를 눌러 주세요.</p>
      </Panel>
      <Right>
        <div className="pb-verify-email-page-content">
          <header>
            <AuthBrand />
            <AccountSteps current={1} />
            <h1>이메일을 확인해 주세요</h1>
            <p>
              {draft.email && <b>{draft.email} </b>}
              인증 흐름을 확인하는 미리보기예요. 실제 인증 메일은 발송하지
              않아요.
            </p>
          </header>
          <aside className="notice">
            메일이 보이지 않으면 스팸함도 확인해 주세요. 링크는 24시간 동안
            유효해요.
          </aside>
          <Button
            type="button"
            variant="outline"
            disabled={seconds > 0}
            onClick={() => {
              setSeconds(60);
              setReminder((count) => count + 1);
            }}
          >
            인증 메일 다시 보내기{seconds > 0 ? ` (${seconds}초 후 가능)` : ''}
          </Button>
          {reminder > 0 && (
            <AuthToast
              key={reminder}
              message="재전송 화면을 확인했어요. 실제 메일은 발송되지 않아요."
            />
          )}
          <Button
            type="button"
            onClick={() => router.push('/onboarding/company')}
          >
            인증했어요
          </Button>
          <TextLink href="/signup">이메일 주소 바꾸기</TextLink>
        </div>
      </Right>
    </Layout>
  );
}
