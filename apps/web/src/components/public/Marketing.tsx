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
  .lookup {
    display: none;
  }
  @media (min-width: 761px) {
    .landing .intro {
      isolation: isolate;
    }
    .landing .intro > div:first-child > small {
      position: absolute;
      top: 18%;
      left: 6%;
      padding: 8px 14px;
      border: 1px solid #ffffff14;
      border-radius: 24px;
    }
    .landing .intro h1 {
      margin-top: 12vh;
    }
    .floatCards {
      position: absolute;
      inset: 0;
      width: 100%;
      pointer-events: none;
    }
    .floatCards div {
      position: absolute;
      width: 17.5%;
      min-width: 165px;
    }
    .floatCards div:first-of-type {
      left: 59.8%;
      top: 22%;
    }
    .floatCards div:last-of-type {
      right: 4.8%;
      bottom: 9%;
      width: 16.6%;
    }
    .floatCards .lookup {
      display: block;
      position: absolute;
      left: 62%;
      bottom: 15%;
      width: 20%;
      padding: 16px 18px;
      border-radius: 14px;
      background: #77263a;
      font-size: 13px;
    }
    .paperPieces {
      position: absolute;
      inset: 0;
      z-index: -1;
      pointer-events: none;
    }
    .paperPieces i {
      position: absolute;
      width: 1.8vw;
      aspect-ratio: 1;
      clip-path: polygon(70% 0, 100% 100%, 0 77%);
      background: #ad425a;
    }
    .paperPieces i:nth-child(1) {
      left: 6%;
      bottom: 10%;
    }
    .paperPieces i:nth-child(2) {
      left: 47%;
      bottom: 14%;
      background: #cf9760;
    }
    .paperPieces i:nth-child(3) {
      left: 51%;
      top: 14%;
      background: #e6d4d6;
      width: 2.7vw;
    }
    .paperPieces i:nth-child(4) {
      left: 78%;
      top: 8%;
    }
    .paperPieces i:nth-child(5) {
      right: 7%;
      bottom: 4%;
      background: #d9bac0;
      width: 3vw;
    }
  }
  .ribbon {
    padding: 20px 4vw;
    background: #792039;
    color: white;
    word-spacing: 14px;
    text-align: center;
  }
  .journey section {
    min-height: clamp(380px, 42vw, 840px);
    margin: 0;
    padding: 7vw;
    display: grid;
    align-content: center;
    gap: 22px;
    background: #fbf7f0;
  }
  .journey section:nth-child(2),
  .journey section:nth-child(3),
  .journey .signupBand {
    background: #180e12;
    color: white;
  }
  .journey h2 {
    font-size: clamp(32px, 4vw, 76px);
    margin: 0;
  }
  .journey .path {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    flex-wrap: wrap;
    border-top: 2px dashed #96334a;
    padding: 30px 0;
  }
  .journey .signupCard {
    border-radius: 36px;
    background: linear-gradient(125deg, #761d37, #ae3c51 70%, #e3a063);
    padding: clamp(24px, 5vw, 96px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
  }
  .journey .signupCard .mascot {
    width: min(260px, 38vw);
  }
  .journey .btn {
    color: #18181b;
    background: white;
    margin: 10px 10px 0 0;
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
                <span className="paperPieces" aria-hidden>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="lookup">템플릿을 찾는 중…</span>
                <div>
                  <small>주간 보고 · 검토 중</small>
                  <b>11월 5주차 주간 보고</b>
                  <small>검토대기　→　확정</small>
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
        {landing && (
          <div className="journey">
            <section>
              <h2>보고서 작성부터 전달까지</h2>
              <div className="path">
                {['템플릿 선택', '보고서 작성', '검토 요청', '확정 · 전달'].map(
                  (name) => (
                    <b key={name}>{name}</b>
                  ),
                )}
              </div>
            </section>
            <section>
              <h2>팀의 기록을 한 공간에</h2>
              <p>스페이스별 보드에서 작성 중인 문서와 검토 요청을 확인해요.</p>
              <Link href="/preview/home">홈 둘러보기 →</Link>
            </section>
            <section>
              <h2>유저 반응 모니터링</h2>
              <p>게임 리뷰의 변화와 대표 의견을 주간 보고서로 확인해요.</p>
              <Link href="/spaces/demo/reports/week4">보고서 열기 →</Link>
            </section>
            <section>
              <h2>어떤 글이 필요한지 말해 보세요</h2>
              <p>오목이와 함께 양식을 고르고 초안을 시작해요.</p>
              <Link href="/spaces/demo/omok">오목이 열기 →</Link>
            </section>
            <section className="signupBand">
              <div className="signupCard">
                <div>
                  <h2>
                    첫 보고서,
                    <br />
                    오늘 접어 볼까요?
                  </h2>
                  <p>가입하고 회사를 만들면 바로 시작할 수 있어요.</p>
                  <Link className="btn" href="/signup">
                    무료로 시작하기
                  </Link>
                  <Link className="btn" href="/guide">
                    사용 가이드 보기
                  </Link>
                </div>
                <div className="mascot" aria-hidden />
              </div>
            </section>
          </div>
        )}
        {!guide && !landing && (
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
