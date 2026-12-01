'use client';

import type { ReactNode } from 'react';
import { Brand, Layout, Panel, Right } from '@/components/AuthLayout';
import { AccountSteps } from '@/components/AccountSteps';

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
      <Panel className="pb-onboarding-onboarding-art">
        <h2>{caption}</h2>
        <p>{detail}</p>
      </Panel>
      <Right>
        <div className="pb-onboarding-onboarding-content">
          <header>
            <Brand />
            {company && <AccountSteps current={2} />}
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          {children}
        </div>
      </Right>
    </Layout>
  );
}
