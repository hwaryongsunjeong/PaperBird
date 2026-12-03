'use client';
import { AccountSteps } from '@/features/auth/components/AccountSteps';
import { Layout, Panel, Right } from '@/components/common/AuthLayout';
import { AuthBrand } from '@/features/auth/components/AuthControls';
import { useSignupPreview } from '@/features/auth/model/authPreview';
import { EmailVerification } from '@/features/auth/components/EmailVerification';
import { useEmailVerification } from '@/features/auth/model/useEmailVerification';
import { TextLink } from '@/components/common/TextLink';
export default function Page() {
  const draft = useSignupPreview();
  const verification = useEmailVerification(undefined, draft.email);
  const email = verification.proof?.email ?? draft.email;
  return (
    <Layout>
      <Panel className="pb-verify-email-page-art">
        <h2>이메일을 인증해 주세요</h2>
        <p>메일로 받은 6자리 번호를 입력해 주세요.</p>
      </Panel>
      <Right>
        <div className="pb-verify-email-page-content">
          <header>
            <AuthBrand />
            <AccountSteps current={1} />
            <h1>이메일 확인</h1>
            <p>{email || '회원가입 화면에서 이메일을 입력해 주세요.'}</p>
          </header>
          <EmailVerification email={email} verification={verification} />
          <TextLink href="/signup">
            {verification.verified
              ? '가입 정보 입력 계속하기'
              : '이메일 주소 입력·변경하기'}
          </TextLink>
        </div>
      </Right>
    </Layout>
  );
}
