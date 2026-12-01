'use client';
import styled from '@emotion/styled';
import { Brand, Layout, Panel, Right } from '@/components/AuthLayout';
import { TextLink } from '@/components/TextLink';
const Art = styled(Panel)`
  --illustration: url('/images/signup.webp');
`;
const Content = styled.div`
  width: 100%;
  max-width: var(--pb-size-420);
  strong {
    display: flex;
    align-items: center;
    gap: var(--pb-size-12);
    font-size: var(--pb-size-24);
  }
  h1 {
    font-size: var(--pb-size-32);
  }
  p {
    color: var(--pb-text-secondary);
  }
`;
export default function Page() {
  return (
    <Layout>
      <Art>
        <h2>
          메일 한 통이면
          <br />
          인증 끝이에요
        </h2>
        <p>받은 편지함에서 인증 링크를 눌러 주세요.</p>
      </Art>
      <Right>
        <Content>
          <Brand />
          <p>1 계정　―　2 회사</p>
          <h1>이메일을 확인해 주세요</h1>
          <p>
            메일의 인증 링크로 가입을 이어가는 단계예요. 현재 화면에서는 인증
            메일을 발송하지 않아요.
          </p>
          <TextLink href="/signup">이메일 주소 바꾸기</TextLink>
        </Content>
      </Right>
    </Layout>
  );
}
