'use client';
import { AccountSteps } from '@/components/AccountSteps';
import { Button } from '@/components/Button';
import { useRouter } from 'next/navigation';

import { Brand, Layout, Panel, Right } from '@/components/AuthLayout';
import { TextLink } from '@/components/TextLink';

export default function Page() {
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
