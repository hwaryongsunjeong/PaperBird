'use client';
import styled from '@emotion/styled';
import { Brand } from './AuthLayout';
import { TextLink } from './TextLink';
const Header = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--pb-size-16);
  padding: var(--pb-size-20) 4%;
  border-bottom: 1px solid var(--pb-border);
  strong {
    display: flex;
    align-items: center;
    gap: var(--pb-size-8);
  }
`;
const Article = styled.article`
  width: min(760px, calc(100% - 48px));
  margin: var(--pb-size-72) auto;
  h1 {
    font-size: var(--pb-size-32);
  }
  section {
    border-top: 1px solid var(--pb-border);
    padding: var(--pb-size-16) 0;
  }
  h2 {
    font-size: var(--pb-size-17);
  }
  aside {
    background: var(--pb-retrospective-bg);
    padding: var(--pb-size-12);
    border-radius: var(--pb-size-12);
    margin-bottom: var(--pb-size-32);
  }
`;
export function PolicyPage({
  title,
  sections,
}: {
  title: string;
  sections: [string, string][];
}) {
  return (
    <>
      <Header>
        <Brand />
        <TextLink href="/signup">회원가입으로 돌아가기</TextLink>
      </Header>
      <main>
        <Article>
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
        </Article>
      </main>
    </>
  );
}
