'use client';
import styled from '@emotion/styled';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { Public } from './PublicLayout';
const Page = styled.div`
  .hero {
    margin: 0;
    padding: 64px max(calc((100vw - 1280px) / 2), 24px);
    border-radius: 0;
    background: #fbf4ec;
    grid-template-columns: 0.84fr 1fr;
    gap: 48px;
  }
  .hero h1 {
    font-size: clamp(32px, 3vw, 52px);
    margin: 16px 0;
  }
  .hero button[aria-pressed='true'] {
    background: #18181b;
    color: white;
  }
  .body {
    max-width: 1240px;
    margin: auto;
    padding: 48px 20px 80px;
  }
  .body > h2 {
    text-align: center;
    margin: 100px 0 40px;
    font-size: 32px;
  }
  .storageMap {
    display: flex;
    gap: 8px;
    padding: 12px;
    background: #f5f5f7;
    border-radius: 10px;
    flex-wrap: wrap;
  }
  .storageMap span {
    background: #eae4f6;
    padding: 4px 8px;
    border-radius: 5px;
  }
  .storageMap span:nth-child(2) {
    background: #dff3e9;
  }
  .storageMap span:nth-child(3) {
    background: #e2effa;
  }
  .featured {
    position: relative;
  }
  .featured::before {
    content: '추천';
    position: absolute;
    top: -14px;
    left: 26px;
    background: #82233b;
    color: white;
    border-radius: 20px;
    padding: 4px 12px;
    font-size: 13px;
  }
  .cards .card {
    padding: 36px 28px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .cards h3 {
    font-size: 38px;
    margin: 30px 0 10px;
  }
  .cards ul {
    list-style: none;
    padding: 16px 0 0;
    border-top: 1px solid #eee;
  }
  .cards li {
    padding: 8px 0;
  }
  .cards li::before {
    content: '✓';
    color: #82233b;
    margin-right: 10px;
  }
  .cards .btn {
    text-align: center;
  }
  .planCompare td,
  .planCompare th {
    padding: 18px 24px;
  }
  .group th {
    background: #f5f5f7;
  }
  details {
    max-width: 800px;
    margin: 0 auto;
    border: 0;
    border-top: 1px solid #eee;
    border-radius: 0;
    padding: 24px 8px;
  }
  .callout {
    margin-top: 64px;
    padding: 40px;
    background: #fbf4ec;
  }
  @media (max-width: 760px) {
    .hero {
      grid-template-columns: 1fr;
      padding: 32px 20px;
      gap: 16px;
    }
    .body > h2 {
      margin: 48px 0 24px;
    }
  }
`;
const features = [
  [
    '공유 서버 · 회사 ID로 데이터 분리',
    '스페이스 3개 · 구성원 10명',
    '유저 반응 보고서 매주 자동 생성',
    '오목이 월 100회',
    '이메일 문의 (영업일 3일 이내)',
  ],
  [
    '전용 리소스로 우선 처리',
    '전용 데이터 저장소로 분리',
    '감사 로그 90일 · IP 허용 목록',
    '스페이스 20개 · 구성원 100명',
    '오목이 월 2,000회',
    '이메일 문의 (영업일 1일 이내)',
  ],
  [
    '프로의 모든 기능',
    'SSO(SAML) · 감사 로그 1년 이상',
    '스페이스·구성원 무제한 협의',
    '전담 담당자 · 도입 지원',
    '보안 점검표 · 계약서 제공',
  ],
];
const groups = [
  [
    '환경 · 속도',
    [
      [
        '데이터 저장 방식',
        '공유 저장소 · 회사 ID로 분리',
        '전용 저장소',
        '전용 저장소 · 협의',
      ],
      [
        '트래픽 처리',
        '공유 자원',
        '전용 리소스 · 우선 처리',
        '전용 리소스 · 협의',
      ],
      [
        '응답 속도 목표',
        '공유 환경 기준',
        '혼잡 시간에도 일정하게 유지',
        'SLA 협의',
      ],
    ],
  ],
  [
    '보안',
    [
      ['전송·저장 암호화', '✓', '✓', '✓'],
      ['감사 로그', '–', '90일', '1년 이상'],
      ['IP 허용 목록', '–', '✓', '✓'],
      ['SSO (SAML)', '–', '–', '✓'],
      ['백업 보관', '7일', '30일', '협의'],
    ],
  ],
  [
    '사용량',
    [
      ['스페이스 수', '3개', '20개', '협의'],
      ['구성원 수', '10명', '100명', '협의'],
      [
        '유저 반응 보고서',
        '매주 자동 생성',
        '매주 자동 생성',
        '매주 자동 생성',
      ],
      ['오목이 사용량', '월 100회', '월 2,000회', '협의'],
    ],
  ],
  [
    '지원',
    [
      ['문의 응답', '영업일 3일 이내', '영업일 1일 이내', '전담 담당자'],
      ['도입 지원', '–', '온보딩 가이드', '맞춤 도입 지원'],
    ],
  ],
] as const;
export function Pricing() {
  const [annual, A] = useState(false);
  return (
    <Public wide lightFooter>
      <Page>
        <section className="hero">
          <div>
            <small>요금제</small>
            <h1>
              우리 팀에 맞는 환경을
              <br />
              골라 보세요
            </h1>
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
        <div className="body">
          <div className="cards">
            {['베이직', '프로', '엔터프라이즈'].map((s, i) => (
              <article
                key={s}
                className={'card ' + (i === 1 ? 'featured' : '')}
              >
                <small>
                  {['공유 환경', '추천 · 전용 환경', '맞춤 환경'][i]}
                </small>
                <h2>{s}</h2>
                <h3>
                  {
                    [
                      '₩0',
                      annual ? '₩232,000 / 월' : '₩290,000 / 월',
                      '별도 문의',
                    ][i]
                  }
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
                <Link
                  className={i === 1 ? 'btn primary' : 'btn'}
                  href={i ? '/contact' : '/signup'}
                >
                  {['무료로 시작하기', '프로 문의하기', '상담 요청하기'][i]}
                </Link>
                <ul>
                  {features[i].map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <h2>베이직과 프로는 무엇이 달라요?</h2>
          <div className="columns" style={{ margin: '20px 0' }}>
            <article className="card">
              <h3>공유 환경</h3>
              <p>공용 인프라에서 회사별 데이터를 구분해요.</p>
              <div className="storageMap">
                <span>회사 A</span>
                <span>회사 B</span>
                <span>회사 C</span>
              </div>
            </article>
            <article className="card">
              <h3>전용 환경</h3>
              <p>팀 전용 리소스로 트래픽을 처리하고 보안을 관리해요.</p>
              <div className="storageMap">
                <span>전용 저장소 · 회사 A</span>
                <span>전용 저장소 · 회사 B</span>
              </div>
            </article>
          </div>
          <h2>플랜 자세히 비교</h2>
          <div className="scroll">
            <table className="planCompare">
              <thead>
                <tr>
                  {['항목', '베이직', '프로', '엔터프라이즈'].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              {groups.map(([group, rows]) => (
                <tbody key={group}>
                  <tr className="group">
                    <th colSpan={4}>{group}</th>
                  </tr>
                  {rows.map(([label, ...values]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {values.map((v, i) => (
                        <td key={i}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <h2>자주 묻는 질문</h2>
          {[
            ['무료로 시작할 수 있나요?', '베이직으로 시작할 수 있어요.'],
            [
              '연간 요금은 어떻게 계산하나요?',
              '월간 기준 금액에서 20% 할인해요.',
            ],
            [
              '전용 환경은 무엇인가요?',
              '팀 전용 리소스를 사용하는 환경이에요.',
            ],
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
          <section className="callout">
            <h2>우리 회사에 맞는 플랜이 고민된다면</h2>
            <div>
              <Link className="btn primary" href="/contact">
                문의하기
              </Link>
              　
              <Link className="btn" href="/signup">
                무료로 시작하기
              </Link>
            </div>
          </section>
        </div>
      </Page>
    </Public>
  );
}
