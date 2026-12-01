'use client';

import { Brand } from './AuthLayout';
import { TextLink } from './TextLink';

export function PolicyPage({
  title,
  sections,
}: {
  title: string;
  sections: [string, string][];
}) {
  return (
    <>
      <header className="pb-components-policy-page-header">
        <Brand />
        <nav>
          <TextLink href="/terms">이용약관</TextLink>{' '}
          <TextLink href="/privacy">개인정보 처리방침</TextLink>{' '}
          <TextLink href="/contact">문의하기</TextLink>{' '}
          <TextLink href="/login">로그인</TextLink>
        </nav>
      </header>
      <main>
        <article
          data-policy={title}
          className="pb-components-policy-page-article"
        >
          <h1>{title}</h1>
          <p className="policyDate">디자인 예시 · 2026년 12월 1일 기준</p>
          <aside>
            디자인 시안을 위한 예시 문구예요. 정식 약관은 법무 검토 후 게시해요.
          </aside>
          <p>PaperBird 서비스 이용을 위한 {title} 예시예요.</p>
          {sections.map(([heading, text]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          ))}
          <TextLink href="/signup">회원가입으로 돌아가기</TextLink>
        </article>
      </main>
    </>
  );
}
