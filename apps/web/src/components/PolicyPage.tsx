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
        <TextLink href="/signup">회원가입으로 돌아가기</TextLink>
      </header>
      <main>
        <article className="pb-components-policy-page-article">
          <h1>{title}</h1>
          <aside>
            디자인 시안을 위한 예시 문구예요. 정식 약관은 법무 검토 후 게시해요.
          </aside>
          {sections.map(([heading, text]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          ))}
        </article>
      </main>
    </>
  );
}
