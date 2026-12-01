'use client';
import Link from 'next/link';
import styled from '@emotion/styled';
import { Public } from './PublicLayout';

const Sections = styled.div`
  .intro {
    position: relative;
    min-height: clamp(500px, 76vh, 920px);
    display: flex;
    gap: 6vw;
    align-items: center;
    justify-content: space-between;
    padding: 7vw 6vw;
    margin: 0;
  }
  h1 {
    font-size: clamp(44px, 5.5vw, 110px);
    line-height: 1.12;
    margin: 24px 0;
  }
  .about,
  .guide {
    background:
      radial-gradient(ellipse at 82% 14%, #fae8ed, transparent 36%), #faf7f1;
  }
  .mascot {
    background: white url('/images/login.webp') 45% 55% / 235% auto;
    border-radius: 12%;
    width: 30%;
    aspect-ratio: 1;
    box-shadow: 0 24px 56px #67263826;
  }
  .guide .intro,
  .guide article,
  .guide nav {
    max-width: 1180px;
    margin: auto;
    padding: 50px 6vw;
  }
  .guide .intro {
    min-height: 400px;
  }
  .guide h1 {
    font-size: clamp(36px, 3.8vw, 76px);
  }
  .guide nav a {
    background: white;
    border: 1px solid #e4e4e7;
    border-radius: 999px;
    padding: 8px 15px;
  }
  .guide article {
    border-top: 1px solid #e9e5df;
  }
  .guide li {
    margin: 18px 0;
  }
  .landing {
    color: white;
    background:
      radial-gradient(ellipse at 4% 20%, #54212d, transparent 40%),
      radial-gradient(ellipse at 95% 80%, #46151f, transparent 42%), #190e13;
  }
  .landing .intro {
    min-height: 86vh;
  }
  .floatCards {
    width: min(36%, 410px);
    display: grid;
    gap: clamp(60px, 15vh, 180px);
  }
  .floatCards div {
    background: #fff;
    color: #18181b;
    padding: 22px;
    border-radius: 18px;
    box-shadow: 0 16px 40px #0002;
  }
  .floatCards b {
    display: block;
    font-size: 24px;
  }
  .ribbon {
    padding: 20px 4vw;
    background: #792039;
    color: white;
    word-spacing: 14px;
    text-align: center;
  }
  .features {
    padding: 6vw;
  }
  .features article {
    padding: 32px 0;
    border-bottom: 1px solid #ddd;
  }
  @media (max-width: 620px) {
    .intro {
      flex-direction: column;
      align-items: flex-start;
    }
    .floatCards {
      width: 100%;
      gap: 12px;
    }
    .mascot {
      width: 48%;
    }
  }
`;
const topics = [
  ['시작하기', '계정 만들기', '회사 만들기', '스페이스 만들기', '/signup'],
  [
    '역할과 권한',
    '구성원 확인',
    '역할 확인',
    '스페이스에 초대',
    '/spaces/demo/members',
  ],
  [
    '보고서 쓰기',
    '템플릿 선택',
    '본문 작성',
    '리뷰어 지정',
    '/spaces/demo/templates',
  ],
  [
    '검토와 확정',
    '검토 요청 확인',
    '코멘트 작성',
    '확정 또는 반려',
    '/spaces/demo/board',
  ],
  [
    '유저 반응 보고서',
    '주간 지표 확인',
    '주차 비교',
    'PDF 내보내기',
    '/spaces/demo/reports',
  ],
  [
    '오목이 활용',
    '작성할 내용 입력',
    '추천 양식 확인',
    '문서로 시작',
    '/spaces/demo/omok',
  ],
];
export function Marketing({ kind }: { kind: 'welcome' | 'about' | 'guide' }) {
  const guide = kind === 'guide',
    landing = kind === 'welcome';
  return (
    <Public wide dark={landing}>
      <Sections>
        <div className={landing ? 'landing' : kind}>
          <section className="intro">
            <div>
              <small>
                {guide
                  ? '사용 가이드'
                  : landing
                    ? '게임사를 위한 AI 보고서 플랫폼'
                    : 'PaperBird 소개'}
              </small>
              <h1>
                {guide ? (
                  <>
                    5분이면 첫 보고서를
                    <br />
                    보낼 수 있어요
                  </>
                ) : landing ? (
                  '접어드려요'
                ) : (
                  <>
                    작은 게임사의
                    <br />
                    보고서도
                    <br />
                    <span style={{ color: '#842039' }}>제대로 접히게</span>
                  </>
                )}
              </h1>
              {!landing && (
                <p>
                  {guide
                    ? '가입부터 검토, 매주 오는 유저 반응 보고서까지 순서대로 안내해요.'
                    : '문서 작성과 검토, 유저의 목소리를 한곳에서 해결해요.'}
                </p>
              )}
            </div>
            {landing ? (
              <aside className="floatCards">
                <div>
                  <small>주간 보고 · 검토 중</small>
                  <b>11월 5주차 주간 보고</b>
                </div>
                <div>
                  <small>이번 주 추천 비율</small>
                  <b>82%</b>
                </div>
              </aside>
            ) : (
              <div className="mascot" aria-hidden />
            )}
          </section>
          {landing && (
            <div className="ribbon">
              주간 보고　 성과 보고　 개선 보고　 유저 반응 모니터링　 회의록　
              검토·확정
            </div>
          )}
          {guide && (
            <>
              <nav>
                {topics.map(([name], i) => (
                  <a key={name} href={'#topic-' + i}>
                    {name}
                  </a>
                ))}
              </nav>
              {topics.map(([name, a, b, c, url], i) => (
                <article key={name} id={'topic-' + i}>
                  <h2>{name}</h2>
                  <ol>
                    {[a, b, c].map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <Link href={url}>화면 열기 →</Link>
                </article>
              ))}
            </>
          )}
        </div>
        {!guide && (
          <div className="features">
            <h2>
              {landing
                ? '보고서 작성부터 검토까지'
                : '이런 일, 익숙하지 않나요?'}
            </h2>
            {topics.slice(2, 5).map(([name, a, b, c, url]) => (
              <article key={name}>
                <h2>{name}</h2>
                <p>
                  {a} · {b} · {c}
                </p>
                <Link href={url}>둘러보기 →</Link>
              </article>
            ))}
            <Link className="btn primary" href="/signup">
              무료로 시작하기
            </Link>
          </div>
        )}
      </Sections>
    </Public>
  );
}
