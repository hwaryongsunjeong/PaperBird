'use client';
import { useStored } from './useStored';
import { FileText, LayoutGrid, Star } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Tabs, Workspace } from './UI';
import { blocks, templates } from './fixtures';
export function Library({
  base,
  space,
  kind,
  initialQuery,
}: {
  base: string;
  space: string;
  kind: 'templates' | 'blocks';
  initialQuery: string;
}) {
  const template = kind === 'templates',
    items = template ? templates : blocks;
  const [q, setQ] = useState(initialQuery),
    [tab, setTab] = useState(template ? 'All' : '전체'),
    [chosen, select] = useState(''),
    [stars, setStars] = useStored<string[]>(space + kind, []);
  const filtered = items.filter(
    (n, i) =>
      n.includes(q) &&
      (tab === 'My Templates' || tab === '별표'
        ? stars.includes(n)
        : tab === 'Popular'
          ? i < 4
          : true),
  );
  return (
    <Workspace title={template ? '템플릿' : '블록'} space={space}>
      {template && (
        <section
          className="panel"
          style={{
            background:
              "linear-gradient(90deg,#fff8ee 5%,transparent 85%),url('/images/templates-banner.webp') center/cover",
            padding: 'clamp(20px,3vw,48px)',
          }}
        >
          <h2>오목이에게 어떤 글이 필요한지 말해 보세요</h2>
          <Link className="primary button" href={base + '/omok'}>
            요청하기
          </Link>
        </section>
      )}
      <div className="toolbar">
        <Tabs
          items={
            template ? ['All', 'My Templates', 'Popular'] : ['전체', '별표']
          }
          value={tab}
          onChange={setTab}
        />
        <input
          aria-label="검색"
          placeholder="이름으로 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className={chosen ? 'split' : ''}>
        <div className="grid">
          {filtered.map((n) => (
            <button className="card" key={n} onClick={() => select(n)}>
              <div
                style={{
                  padding: 24,
                  background: 'var(--pb-surface-muted)',
                  borderRadius: 10,
                }}
              >
                {template ? <FileText size={18} /> : <LayoutGrid size={18} />}　
                {n}
              </div>
              <small>{template ? '보고서 템플릿' : '문서 블록'}</small>
              <h3>{n}</h3>
              <small>사용 {Math.max(1, 44 - items.indexOf(n) * 7)}회</small>
            </button>
          ))}
          {!filtered.length && <p>검색 결과가 없어요.</p>}
        </div>
        {chosen && (
          <aside className="panel">
            <div className="actions">
              <button onClick={() => select('')}>닫기</button>
            </div>
            <h2>{chosen}</h2>
            <p>{chosen} 내용을 문서에 추가해요.</p>
            <div className="toolbar">
              <button
                aria-pressed={stars.includes(chosen)}
                onClick={() => {
                  const next = stars.includes(chosen)
                    ? stars.filter((x) => x !== chosen)
                    : [...stars, chosen];
                  setStars(next);
                }}
              >
                <Star
                  size={16}
                  fill={stars.includes(chosen) ? 'currentColor' : 'none'}
                />{' '}
                별표
              </button>
              <Link
                className="button primary"
                href={
                  base +
                  '/docs/new/edit?' +
                  (template ? 'template' : 'block') +
                  '=' +
                  encodeURIComponent(chosen)
                }
              >
                {template ? '사용' : '템플릿 사용'}
              </Link>
            </div>
          </aside>
        )}
      </div>
    </Workspace>
  );
}
