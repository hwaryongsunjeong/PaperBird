'use client';

import { PolicyHeader } from './PolicyHeader';

export function PolicyPage({
  title,
  sections,
}: {
  title: string;
  sections: [string, string][];
}) {
  return (
    <>
      <PolicyHeader />
      <main>
        <article
          data-policy={title}
          className="pb-components-policy-page-article"
        >
          <div className="policyHeading">
            <h1>{title}</h1>
            <details className="policyContents">
              <summary>목차</summary>
              <nav aria-label="조항 목차">
                {sections.map(([heading], index) => (
                  <a href={'#clause-' + (index + 1)} key={heading}>
                    {heading}
                  </a>
                ))}
              </nav>
            </details>
          </div>
          <p className="policyDate">
            시행일 2026년 12월 1일 · 최종 수정 2026년 12월 1일
          </p>
          <aside>
            디자인 시안용 임시 문구예요. 실제 서비스에는 법무 검토를 거친 내용을
            넣어 주세요.
          </aside>
          <p>
            {title === '이용약관'
              ? 'PaperBird 서비스를 이용해 주셔서 감사해요. 가입하기 전에 아래 내용을 꼭 읽어 주세요.'
              : 'PaperBird는 서비스에 꼭 필요한 개인정보만 모으고, 안전하게 보관해요.'}
          </p>
          {sections.map(([heading, text], index) => (
            <section id={'clause-' + (index + 1)} key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          ))}
        </article>
      </main>
    </>
  );
}
