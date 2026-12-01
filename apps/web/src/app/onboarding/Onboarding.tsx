'use client';
import styled from '@emotion/styled';
import type { ReactNode } from 'react';
import { Brand, Layout, Panel, Right } from '@/components/AuthLayout';
import { AccountSteps } from '@/components/AccountSteps';
const Art = styled(Panel)`
  --illustration: url('/images/signup.webp');
`;
const Content = styled.div`
  max-width: var(--pb-size-420);
  strong {
    display: flex;
    align-items: center;
    gap: var(--pb-size-12);
    font-size: var(--pb-size-24);
  }
  h1 {
    font-size: var(--pb-size-32);
    line-height: 1.3;
    letter-spacing: -0.02em;
    margin: 0;
  }
  header strong + h1 {
    margin-top: var(--pb-size-24);
  }
  header p {
    margin: var(--pb-size-8) 0 var(--pb-size-24);
    color: var(--pb-text-muted);
  }
  form {
    display: grid;
    gap: var(--pb-size-24);
  }
`;
export function Onboarding({
  caption,
  detail,
  title,
  description,
  children,
  company = false,
}: {
  caption: ReactNode;
  detail: string;
  title: string;
  description: string;
  children: ReactNode;
  company?: boolean;
}) {
  return (
    <Layout>
      <Art>
        <h2>{caption}</h2>
        <p>{detail}</p>
      </Art>
      <Right>
        <Content>
          <header>
            <Brand />
            {company && <AccountSteps current={2} />}
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          {children}
        </Content>
      </Right>
    </Layout>
  );
}
