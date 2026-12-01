'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import '../../styles/pricing.css';
import { Public } from './PublicLayout';

const features = [
  [
    '공유 서버 · 회사 ID로 데이터 분리',
    '스페이스 3개 · 구성원 10명',
    '유저 반응 보고서 매주 자동 생성',
    '오목이 월 100회',
    '이메일 문의 (영업일 3일 이내)',
  ],
  [
    '전용 리소스로 우선 처리 (트래픽 급증에도 안정)',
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
        '매주 금요일 18:00 자동 생성',
        '매주 금요일 18:00 자동 생성',
        '매주 금요일 18:00 자동 생성',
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
const questions = [
  [
    '프로로 바꾸면 데이터가 옮겨지나요?',
    '기존 데이터의 이전 범위와 일정을 전환 전에 안내해 드려요. 프로 문의하기로 요청해 주시면 회사 상황에 맞는 전환 절차를 함께 확인해요.',
  ],
  [
    '베이직에서도 다른 회사에 내 데이터가 보이지 않나요?',
    '공유 저장소를 사용해도 회사 ID로 데이터를 구분해요. 문서와 구성원 정보는 회사별 권한에 따라 접근할 수 있어요.',
  ],
  [
    '누가 플랜을 바꿀 수 있나요?',
    '회사 차원의 운영 권한을 가진 담당자가 문의하기로 변경을 요청할 수 있어요. 필요한 절차와 적용 시점은 상담을 통해 안내해 드려요.',
  ],
  [
    '결제는 어떻게 하나요?',
    '현재는 온라인 결제를 제공하지 않아요. 프로와 엔터프라이즈는 문의하기로 요청해 주시면 이용 조건과 결제 절차를 안내해 드려요.',
  ],
  [
    '연간 결제는 할인이 있나요?',
    '연간 결제 시 월간 금액에서 20% 할인돼요. 프로는 월 ₩232,000, 연 ₩2,784,000이며 VAT는 별도예요. 금액은 시안용 예시예요.',
  ],
];
export function Pricing() {
  const [annual, setAnnual] = useState(false);
  return (
    <Public wide lightFooter>
      <div className="pb-public-pricing-page pb-pricing">
        <section className="priceHero">
          <div className="priceHeroInner">
            <div>
              <small>요금제</small>
              <h1>
                우리 팀에 맞는 환경을
                <br />
                골라 보세요
              </h1>
              <p>
                기본 기능은 모두 같아요. 더 빠른 처리와 더 단단한 보안이 필요할
                때 프로로 올리면 돼요.
              </p>
              <div className="priceBilling" role="group" aria-label="결제 주기">
                <button
                  type="button"
                  aria-pressed={!annual}
                  onClick={() => setAnnual(false)}
                >
                  월 결제
                </button>
                <button
                  type="button"
                  aria-pressed={annual}
                  onClick={() => setAnnual(true)}
                >
                  연 결제 · 20% 할인
                </button>
              </div>
            </div>
            <Image
              src="/images/pricing.webp"
              width={680}
              height={383}
              sizes="(max-width: 900px) calc(100vw - 48px), (max-width: 1350px) 50vw, 680px"
              alt="요금제 카드를 든 오목이"
              priority
            />
          </div>
        </section>
        <div className="priceBody">
          <div className="pricePlans">
            {['베이직', '프로', '엔터프라이즈'].map((name, i) => (
              <article
                key={name}
                className={'pricePlan' + (i === 1 ? ' featured' : '')}
              >
                {i === 1 && <span className="priceRecommended">추천</span>}
                <h2>{name}</h2>
                <p className="pricePlanIntro">
                  {
                    [
                      '작은 팀이 바로 시작하는 공유 환경이에요.',
                      '더 빠르고 더 단단한 전용 환경이 필요한 팀을 위한 플랜이에요.',
                      '규모가 크거나 보안 요건이 까다로운 회사를 위한 맞춤 플랜이에요.',
                    ][i]
                  }
                </p>
                <div
                  className="priceAmount"
                  aria-live={i === 1 ? 'polite' : undefined}
                >
                  {i === 0
                    ? '₩0'
                    : i === 1
                      ? annual
                        ? '₩232,000'
                        : '₩290,000'
                      : '문의'}
                </div>
                {i === 1 && (
                  <p className="pricePeriod">
                    / 월{annual ? ' · 연간 결제' : ''}
                  </p>
                )}
                <p className="priceBasis">
                  {i === 0
                    ? '기본 기능을 모두 사용해요'
                    : i === 1
                      ? annual
                        ? '연 ₩2,784,000 · 워크스페이스(회사) 기준'
                        : '워크스페이스(회사) 기준'
                      : '요구사항에 맞춰 견적을 드려요'}
                </p>
                <Link
                  className={'priceButton' + (i === 1 ? ' primary' : '')}
                  href={i ? '/contact?kind=other' : '/signup'}
                >
                  {['무료로 시작하기', '프로 문의하기', '상담 요청하기'][i]}
                </Link>
                <ul>
                  {features[i].map((item) => (
                    <li key={item}>
                      <Check size={17} aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="priceDisclaimer">
            금액과 수치는 시안용 예시예요. VAT 별도.
          </p>
          <section className="priceSection">
            <div className="priceSectionHeading">
              <h2>베이직과 프로는 무엇이 달라요?</h2>
              <p>
                핵심은 데이터를 어디에 두고, 얼마나 여유롭게 처리하느냐예요.
              </p>
            </div>
            <div className="priceEnvironments">
              <article className="priceEnvironment">
                <h3>베이직 · 공유 환경</h3>
                <p>
                  여러 회사가 같은 저장소를 쓰고, 데이터는 회사 ID로 나눠요.
                </p>
                <div className="priceStore">
                  <span>하나의 저장소</span>
                  <div className="priceCompanies">
                    {['A', 'B', 'C'].map((company) => (
                      <span
                        key={company}
                        className={'priceCompany ' + company.toLowerCase()}
                      >
                        회사 {company}
                      </span>
                    ))}
                  </div>
                  <small>
                    모든 요청에 회사 ID를 붙여 내 회사 데이터만 불러와요.
                  </small>
                </div>
              </article>
              <article className="priceEnvironment">
                <h3>프로 · 전용 환경</h3>
                <p>우리 회사만의 저장소와 처리 자원을 써요.</p>
                <div className="priceDedicatedStores">
                  {['A', 'B'].map((company) => (
                    <div className="priceStore" key={company}>
                      <span>전용 저장소</span>
                      <div className={'priceCompany ' + company.toLowerCase()}>
                        회사 {company}
                      </div>
                    </div>
                  ))}
                </div>
                <small>
                  회사마다 저장소와 처리 자원이 따로 있어 다른 회사의 트래픽
                  영향을 받지 않아요.
                </small>
              </article>
            </div>
          </section>
          <section className="priceSection">
            <div className="priceSectionHeading">
              <h2>플랜 자세히 비교</h2>
              <p>한눈에 비교해 보세요.</p>
            </div>
            <div
              className="priceTableScroll"
              role="region"
              aria-label="플랜 상세 비교표"
              tabIndex={0}
            >
              <table className="planCompare">
                <colgroup>
                  <col />
                  <col />
                  <col />
                  <col />
                </colgroup>
                <thead>
                  <tr>
                    {['기능', '베이직', '프로', '엔터프라이즈'].map((label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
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
                        <th scope="row">
                          {label}
                          {label === '응답 속도 목표' && (
                            <small>예시 문구 · 실제 수치는 운영 후 확정</small>
                          )}
                        </th>
                        {values.map((value, i) => (
                          <td key={i}>
                            {value === '✓' ? (
                              <Check size={18} aria-label="지원" />
                            ) : value === '–' ? (
                              <span
                                className="unavailable"
                                aria-label="지원하지 않음"
                              >
                                –
                              </span>
                            ) : (
                              value
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          </section>
          <section className="priceSection">
            <div className="priceSectionHeading">
              <h2>자주 묻는 질문</h2>
              <p>궁금한 점이 더 있다면 문의해 주세요.</p>
            </div>
            <div className="priceQuestions">
              {questions.map(([question, answer]) => (
                <details key={question}>
                  <summary>
                    {question}
                    <Plus size={16} className="plus" aria-hidden />
                    <Minus size={16} className="minus" aria-hidden />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
          <section className="priceCallout">
            <div>
              <h2>우리 회사에 맞는 플랜이 고민된다면</h2>
              <p>
                팀 규모와 보안 요건을 알려 주시면 맞는 플랜을 추천해 드려요.
              </p>
            </div>
            <div>
              <Link className="priceButton primary" href="/contact?kind=other">
                문의하기
              </Link>
              <Link className="priceButton" href="/signup">
                무료로 시작하기
              </Link>
            </div>
          </section>
        </div>
      </div>
    </Public>
  );
}
