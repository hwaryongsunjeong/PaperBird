'use client';
import { AccountSteps } from '@/components/AccountSteps';
import { Button } from '@/components/Button';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Brand, Layout, Panel, Right } from '@/components/AuthLayout';
import { TextLink } from '@/components/TextLink';

export default function Page() {
  const [reminder, setReminder] = useState(false);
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
          <Brand />
          <AccountSteps current={1} />
          <h1>이메일을 확인해 주세요</h1>
          <p>
            메일의 인증 링크로 가입을 이어가는 단계예요. 현재 화면에서는 인증
            메일을 발송하지 않아요.
          </p>
          <aside className="notice">
            메일이 보이지 않으면 스팸함도 확인해 주세요. 링크는 24시간 동안
            유효해요.
          </aside>
          <Button
            type="button"
            variant="outline"
            onClick={() => setReminder(true)}
          >
            인증 메일 다시 보내기
          </Button>
          {reminder && (
            <p role="status">
              인증 메일 재발송은 인증 서비스 연결 후 사용할 수 있어요.
            </p>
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
