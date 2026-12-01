'use client';
import Link from 'next/link';

import { type ReactNode } from 'react';
import styled from '@emotion/styled';
import { Brand } from '../AuthLayout';
export const Site = styled.main`
  min-height: 100vh;
  color: var(--pb-text-primary);
  header,
  footer {
    display: flex;
    gap: 20px;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    padding: 18px clamp(16px, 5vw, 80px);
    border-bottom: 1px solid var(--pb-border);
  }
  header strong {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 20px;
  }
  nav,
  .actions {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }
  a {
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }
  .wrap {
    width: min(1160px, calc(100% - 40px));
    margin: 48px auto 72px;
  }
  .hero,
  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 32px;
    align-items: center;
  }
  .hero {
    padding: clamp(24px, 5vw, 68px);
    border-radius: 18px;
    background: #f9f4ed;
    margin-bottom: 36px;
  }
  .hero img {
    width: 100%;
    height: auto;
    border-radius: 12px;
  }
  h1 {
    font-size: clamp(32px, 4vw, 60px);
    letter-spacing: -0.04em;
    line-height: 1.15;
  }
  h2 {
    font-size: 24px;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
  .card,
  details {
    border: 1px solid var(--pb-border);
    padding: 24px;
    border-radius: 16px;
    margin: 12px 0;
  }
  .columns {
    align-items: start;
    grid-template-columns: 2fr 3fr;
    margin: 80px auto;
    max-width: 1100px;
  }
  .columns h1 {
    font-size: 36px;
  }
  .columns .primary {
    width: 100%;
  }
  .contactInfo,
  .callout {
    background: var(--pb-surface-muted);
    padding: 22px;
    border-radius: 14px;
  }
  .planCompare td:nth-child(3),
  .planCompare th:nth-child(3) {
    background: var(--pb-brand-soft);
  }
  .callout {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }
  .featured {
    border: 2px solid var(--pb-brand);
  }
  label {
    display: grid;
    gap: 6px;
    margin: 14px 0;
  }
  input,
  select,
  textarea {
    padding: 12px;
    border: 1px solid var(--pb-border);
    border-radius: 10px;
    font: inherit;
    max-width: 100%;
  }
  textarea {
    min-height: 120px;
  }
  button,
  .btn {
    display: inline-block;
    border: 1px solid var(--pb-border);
    border-radius: 12px;
    padding: 10px 18px;
    background: white;
    cursor: pointer;
    font: inherit;
  }
  .primary {
    background: var(--pb-brand);
    color: white;
  }
  summary {
    cursor: pointer;
    font-weight: 600;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  td,
  th {
    padding: 14px;
    text-align: left;
    border-bottom: 1px solid var(--pb-border);
  }
  footer {
    background: var(--pb-bg-app);
    color: white;
  }
  footer.lightFooter {
    background: white;
    color: var(--pb-text-muted);
    border-top: 1px solid var(--pb-border-subtle);
  }
  footer.landingFooter {
    display: block;
    background: #130b0e;
    padding: 64px 6vw 28px;
  }
  .footerLinks {
    display: flex;
    align-items: flex-start;
    gap: clamp(24px, 6vw, 112px);
    flex-wrap: wrap;
    margin: 0 0 48px;
  }
  .footerLinks > div:first-child {
    margin-right: auto;
  }
  .footerLinks nav {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
  .landingFooter > nav {
    padding-top: 20px;
    border-top: 1px solid #ffffff22;
    font-size: 13px;
  }
  section {
    margin: 28px 0;
  }
  @media (max-width: 760px) {
    .hero,
    .cards,
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
    header,
    nav {
      gap: 10px;
    }
    .wrap {
      width: calc(100% - 28px);
    }
  }
`;
export function Public({
  children,
  wide = false,
  lightFooter = false,
  dark = false,
}: {
  children: ReactNode;
  wide?: boolean;
  lightFooter?: boolean;
  dark?: boolean;
}) {
  return (
    <Site>
      <header
        style={dark ? { background: '#190e13', color: 'white' } : undefined}
      >
        <Link href="/welcome">
          <Brand />
        </Link>
        <nav>
          {[
            ['소개', '/about'],
            ['사용 가이드', '/guide'],
            ['요금제', '/pricing'],
            ['로그인', '/login'],
          ].map(([n, u]) => (
            <Link key={u} href={u}>
              {n}
            </Link>
          ))}
          <Link className="btn primary" href="/signup">
            시작하기
          </Link>
        </nav>
      </header>
      <div className={wide ? undefined : 'wrap'}>{children}</div>
      <footer
        className={
          dark ? 'landingFooter' : lightFooter ? 'lightFooter' : undefined
        }
      >
        {dark && (
          <div className="footerLinks">
            <div>
              <Brand />
              <p>게임사의 보고서 작성과 검토를 한 공간에서.</p>
            </div>
            <nav aria-label="서비스">
              <b>서비스</b>
              <Link href="/about">소개</Link>
              <Link href="/guide">사용 가이드</Link>
              <Link href="/spaces/demo/reports">유저 반응 보고서</Link>
            </nav>
            <nav aria-label="시작하기">
              <b>시작하기</b>
              <Link href="/login">로그인</Link>
              <Link href="/signup">회원가입</Link>
              <Link href="/contact">도움이 필요해요</Link>
            </nav>
          </div>
        )}
        © 2026 PaperBird
        <nav>
          <Link href="/terms">이용약관</Link>
          <Link href="/privacy">개인정보 처리방침</Link>
          <Link href="/contact">문의하기</Link>
        </nav>
      </footer>
    </Site>
  );
}
