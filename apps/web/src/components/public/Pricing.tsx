'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { Public } from './PublicLayout';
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
      <h2>공유 환경과 전용 환경</h2>
      <div className="columns" style={{ margin: '20px 0' }}>
        <article className="card">
          <h3>공유 환경</h3>
          <p>공용 인프라에서 회사별 데이터를 구분해요.</p>
        </article>
        <article className="card">
          <h3>전용 환경</h3>
          <p>팀 전용 리소스로 트래픽을 처리하고 보안을 관리해요.</p>
        </article>
      </div>
      <h2>플랜 비교</h2>
      <div className="scroll">
        <table className="planCompare">
          <thead>
            <tr>
              {['항목', '베이직', '프로', '엔터프라이즈'].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ['환경 · 속도', '공유 환경', '팀 전용 환경', '맞춤 구성'],
              [
                '보안',
                '회사별 데이터 분리',
                '전용 리소스',
                '보안 요구사항 협의',
              ],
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
      <section className="callout">
        <h2>팀에 맞는 플랜이 궁금한가요?</h2>
        <Link className="btn primary" href="/contact">
          문의하기
        </Link>
      </section>
    </Public>
  );
}
