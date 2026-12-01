'use client';
import { Button } from '../ui/button';
import { Bell, FileText } from 'lucide-react';
import { useStored } from './useStored';
import { useState } from 'react';
import Link from 'next/link';
import { Tabs, Workspace } from './UI';
import { blocks, people, templates } from './fixtures';
const entries = [
  [
    '문서',
    '11월 4주차 주간 보고',
    '/spaces/demo/docs/' + encodeURIComponent('11월 4주차 주간 보고'),
  ],
  [
    '문서',
    '로딩 시간 최적화 개선 보고',
    '/spaces/demo/docs/' + encodeURIComponent('로딩 시간 최적화 개선 보고'),
  ],
  ['보고서', '11월 4주 유저 반응 보고서', '/spaces/demo/reports/week4'],
  ...blocks.map((t) => [
    '블록',
    t,
    '/spaces/demo/blocks?q=' + encodeURIComponent(t),
  ]),
  ...people.map((t) => ['구성원', t, '/spaces/demo/members']),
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
        <Button variant="outline">검색</Button>
      </form>
      <Tabs
        items={['전체', '문서', '보고서', '템플릿', '블록', '구성원']}
        value={tab}
        onChange={T}
      />
      <section className="panel">
        <h2>검색 결과 {found.length}개</h2>
        <ul className="list">
          {found.map(([kind, title, url]) => (
            <li className="discoveryRow" key={title}>
              <FileText size={18} />
              <div>
                <small>{kind} · 테트리스RPG</small>
                <h3>
                  <Link href={url}>{title}</Link>
                </h3>
              </div>
            </li>
          ))}
        </ul>
        {!found.length && <p>검색 결과가 없어요.</p>}
      </section>
    </Workspace>
  );
}
const alerts = [
  [
    '문서 검토 요청',
    '11월 4주차 주간 보고',
    '/spaces/demo/docs/' + encodeURIComponent('11월 4주차 주간 보고'),
  ],
  ['보고서 도착', '테트리스RPG 유저 반응 보고서', '/spaces/demo/reports/week4'],
  [
    '코멘트',
    '로딩 시간 최적화 개선 보고',
    '/spaces/demo/docs/' + encodeURIComponent('로딩 시간 최적화 개선 보고'),
  ],
  [
    '확정·반려',
    '서버 점검 공지 개선 보고가 반려됐어요',
    '/spaces/demo/docs/' + encodeURIComponent('서버 점검 공지 개선 보고'),
  ],
  [
    '구성원',
    '이세준님이 테트리스RPG 스페이스에 참여했어요',
    '/spaces/demo/members',
  ],
  ['확정·반려', '게임 이벤트 2차 성과 보고가 확정됐어요', '/spaces/demo/board'],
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
        <Tabs
          items={[
            '전체',
            '읽지 않음',
            '문서 검토 요청',
            '확정·반려',
            '보고서 도착',
            '구성원',
          ]}
          value={tab}
          onChange={T}
        />
        <Button variant="outline" onClick={() => mark(alerts.map((_, i) => i))}>
          모두 읽음
        </Button>
      </div>
      <ul className="list">
        {alerts.map(
          ([kind, title, url], i) =>
            (tab === '전체' ||
              tab === kind ||
              (tab === '읽지 않음' && !read.includes(i))) && (
              <li className="discoveryRow" key={title}>
                <Bell size={18} />
                <div>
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
                </div>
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
