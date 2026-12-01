'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { Brand } from './AuthLayout';
const Site = styled.main`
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
function Public({ children }: { children: ReactNode }) {
  return (
    <Site>
      <header>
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
      <div className="wrap">{children}</div>
      <footer>
        PaperBird
        <nav>
          <Link href="/terms">이용약관</Link>
          <Link href="/privacy">개인정보 처리방침</Link>
          <Link href="/contact">문의하기</Link>
        </nav>
      </footer>
    </Site>
  );
}
export function Pricing() {
  const [annual, A] = useState(false);
  return (
    <Public>
      <section className="hero">
        <div>
          <h1>팀에 맞는 요금제</h1>
          <p>공유 환경부터 전용 환경까지, 팀에 맞게 선택해요.</p>
          <button aria-pressed={!annual} onClick={() => A(false)}>
            월간
          </button>
          <button aria-pressed={annual} onClick={() => A(true)}>
            연간 · 20% 할인
          </button>
        </div>
        <Image
          src="/images/pricing.webp"
          width={640}
          height={360}
          alt="요금제 카드를 든 오목이"
        />
      </section>
      <div className="cards">
        {['베이직', '프로', '엔터프라이즈'].map((s, i) => (
          <article key={s} className={'card ' + (i === 1 ? 'featured' : '')}>
            <small>{['공유 환경', '추천 · 전용 환경', '맞춤 환경'][i]}</small>
            <h2>{s}</h2>
            <h3>
              {['₩0', annual ? '₩19,200 / 월' : '₩24,000 / 월', '별도 문의'][i]}
            </h3>
            <p>
              {
                [
                  '보고서 작성과 팀 협업',
                  '팀 전용 환경과 확장된 지원',
                  '조직별 운영·보안 요구 사항 상담',
                ][i]
              }
            </p>
            <Link className="btn primary" href={i ? '/contact' : '/signup'}>
              {i ? '문의하기' : '무료로 시작하기'}
            </Link>
          </article>
        ))}
      </div>
      <h2>플랜 비교</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {['항목', '베이직', '프로', '엔터프라이즈'].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ['환경', '공유', '전용', '맞춤'],
              ['지원', '기본', '우선', '전담'],
              ['사용량', '기본', '확장', '협의'],
            ].map((row) => (
              <tr key={row[0]}>
                {row.map((c) => (
                  <td key={c}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>자주 묻는 질문</h2>
      {[
        ['무료로 시작할 수 있나요?', '베이직으로 시작할 수 있어요.'],
        ['연간 요금은 어떻게 계산하나요?', '월간 기준 금액에서 20% 할인해요.'],
        ['전용 환경은 무엇인가요?', '팀 전용 리소스를 사용하는 환경이에요.'],
        ['플랜은 어떻게 변경하나요?', '문의하기에서 요청해 주세요.'],
        [
          '엔터프라이즈 상담이 가능한가요?',
          '조직의 요구 사항을 문의로 보내 주세요.',
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </Public>
  );
}
export function Contact() {
  const [done, D] = useState(false);
  return (
    <Public>
      <div className="columns">
        <div>
          <h1>문의하기</h1>
          <p>PaperBird 사용 중 궁금한 점을 알려 주세요.</p>
        </div>
        <form
          className="card"
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            D(true);
          }}
        >
          {done ? (
            <p role="status">문의 입력을 확인했어요.</p>
          ) : (
            <>
              <label>
                문의 유형
                <select>
                  <option>서비스 이용</option>
                  <option>요금제</option>
                  <option>기술 지원</option>
                </select>
              </label>
              <label>
                이름
                <input required />
              </label>
              <label>
                이메일
                <input type="email" required />
              </label>
              <label>
                내용
                <textarea required />
              </label>
              <button className="primary">보내기</button>
            </>
          )}
        </form>
      </div>
    </Public>
  );
}
export function Marketing({ kind }: { kind: 'welcome' | 'about' | 'guide' }) {
  const guide = kind === 'guide';
  return (
    <Public>
      <section className="hero">
        <div>
          <h1>
            {guide
              ? 'PaperBird 사용 가이드'
              : kind === 'about'
                ? '팀의 기록을 잇는 PaperBird'
                : '보고서 작성부터 검토까지'}
          </h1>
          <p>보고서, 문서 검색, 게임 유저 반응을 한 공간에서 확인해요.</p>
          <Link
            className="btn primary"
            href={guide ? '/preview/home' : '/signup'}
          >
            {guide ? '홈 둘러보기' : '시작하기'}
          </Link>
        </div>
        <Image
          src={
            kind === 'about'
              ? '/images/signup.webp'
              : '/images/templates-banner.webp'
          }
          alt="문서를 준비하는 오목이"
          width={640}
          height={360}
        />
      </section>
      <div className="cards">
        {[
          [
            '스페이스 만들기',
            '게임 하나에 스페이스 하나를 연결해요.',
            '/onboarding/space',
          ],
          [
            '보고서 작성',
            '템플릿으로 문서를 시작하고 리뷰어에게 검토를 요청해요.',
            '/spaces/demo/templates',
          ],
          [
            '유저 반응 확인',
            '매주 게임 리뷰의 변화와 대표 의견을 확인해요.',
            '/spaces/demo/reports',
          ],
        ].map(([t, b, u]) => (
          <article key={t} className="card">
            <h2>{t}</h2>
            <p>{b}</p>
            <Link href={u}>둘러보기 →</Link>
          </article>
        ))}
      </div>
    </Public>
  );
}
export function Missing() {
  return (
    <Public>
      <section
        style={{ maxWidth: 560, margin: '50px auto', textAlign: 'center' }}
      >
        <Image
          src="/images/not-found.webp"
          alt="지도를 들고 있는 오목이와 숫자 404"
          width={480}
          height={320}
          style={{ width: '100%', height: 'auto' }}
        />
        <h2>찾으시는 페이지가 접혀서 사라졌어요</h2>
        <Link className="btn primary" href="/">
          홈으로
        </Link>
      </section>
    </Public>
  );
}
