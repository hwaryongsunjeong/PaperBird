'use client';
import { useStored } from './useStored';
import { useState } from 'react';
import Link from 'next/link';
import { Tabs, Workspace } from './UI';
import { templates } from './fixtures';
const entries = [
  ['문서', '11월 4주차 주간 보고', '/spaces/demo/docs/demo'],
  ['문서', '로딩 시간 최적화 개선 보고', '/spaces/demo/docs/2'],
  ['보고서', '11월 4주 유저 반응 보고서', '/spaces/demo/reports/week4'],
  ...templates.map((t) => [
    '템플릿',
    t,
    '/spaces/demo/templates?q=' + encodeURIComponent(t),
  ]),
];
export function Search({ initial }: { initial: string }) {
  const [q, Q] = useState(initial),
    [tab, T] = useState('전체');
  const found = entries.filter(
    ([kind, title]) =>
      (tab === '전체' || tab === kind) && title.includes(q.trim()),
  );
  return (
    <Workspace title="통합 검색">
      <form className="toolbar" action="/search">
        <input
          aria-label="검색어"
          name="q"
          type="search"
          value={q}
          placeholder="문서, 템플릿, 보고서 검색"
          onChange={(e) => Q(e.target.value)}
        />
        <button>검색</button>
      </form>
      <Tabs
        items={['전체', '문서', '템플릿', '보고서']}
        value={tab}
        onChange={T}
      />
      <section className="panel">
        <h2>검색 결과 {found.length}개</h2>
        <ul className="list">
          {found.map(([kind, title, url]) => (
            <li key={title}>
              <small>{kind} · 테트리스RPG</small>
              <h3>
                <Link href={url}>{title}</Link>
              </h3>
            </li>
          ))}
        </ul>
        {!found.length && <p>검색 결과가 없어요.</p>}
      </section>
    </Workspace>
  );
}
const alerts = [
  ['문서 검토 요청', '11월 4주차 주간 보고', '/spaces/demo/docs/demo'],
  ['보고서 도착', '테트리스RPG 유저 반응 보고서', '/spaces/demo/reports/week4'],
  ['코멘트', '로딩 시간 최적화 개선 보고', '/spaces/demo/docs/2'],
];
export function Notifications() {
  const [read, R] = useStored<number[]>('read', []),
    [tab, T] = useState('전체');
  function mark(ids: number[]) {
    R(ids);
  }
  return (
    <Workspace title="알림">
      <div className="toolbar">
        <Tabs items={['전체', '읽지 않음']} value={tab} onChange={T} />
        <button onClick={() => mark(alerts.map((_, i) => i))}>모두 읽음</button>
      </div>
      <ul className="list">
        {alerts.map(
          ([kind, title, url], i) =>
            (tab === '전체' || !read.includes(i)) && (
              <li key={title}>
                <small>
                  {kind} · {read.includes(i) ? '읽음' : '읽지 않음'}
                </small>
                <h3>
                  <Link
                    href={url}
                    onClick={() => mark([...new Set([...read, i])])}
                  >
                    {title}
                  </Link>
                </h3>
              </li>
            ),
        )}
      </ul>
      {tab === '읽지 않음' && read.length === alerts.length && (
        <p>읽지 않은 알림이 없어요.</p>
      )}
    </Workspace>
  );
}
