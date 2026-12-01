'use client';
import { Button } from '../ui/button';
import {
  Bell,
  FileText,
  MessageCircle,
  Users,
  CheckCheck,
  Undo2,
  Search as SearchIcon,
} from 'lucide-react';
import { subscribe, useStored } from './useStored';
import { Fragment, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { sampleName, sampleIds } from '../home/sample';
import { templateSearchText } from './templateCatalog';
import { useBoardDocuments } from './documentCatalog';
import { Tabs, Workspace } from './UI';
import { blocks, people, templateCatalog } from './fixtures';
import { readSpace } from './spacePreview';
import { customTemplateSearchEntries } from './customTemplateSearch';

function customLibrarySnapshot() {
  const localName = readSpace()?.name ?? null;
  const spaces = localName === null ? sampleIds : [...sampleIds, 'local'];
  return JSON.stringify({
    localName,
    templates: customTemplateSearchEntries(spaces, (key) =>
      sessionStorage.getItem(key),
    ),
  });
}
const emptyCustomLibrary = '{"localName":null,"templates":[]}';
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
  [
    '문서',
    '서버 점검 결과 보고',
    '/spaces/block-puzzle/docs/' + encodeURIComponent('서버 점검 결과 보고'),
  ],
  ['보고서', '11월 4주 유저 반응 보고서', '/spaces/demo/reports/week4'],
  ...blocks.map((t) => [
    '블록',
    t,
    '/spaces/demo/blocks?q=' + encodeURIComponent(t),
  ]),
  ...people.map((t) => ['구성원', t, '/spaces/demo/members']),
  ...templateCatalog.map((t) => [
    '템플릿',
    t.name,
    '/spaces/demo/templates?q=' + encodeURIComponent(t.id),
  ]),
];
const snippets: Record<string, string> = {
  '로딩 시간 최적화 개선 보고':
    '첫 화면 진입 기준 평균 로딩 시간이 4.1초에서 2.6초로 줄었다. 저사양 기기는 추가 측정이 필요하다.',
  '11월 4주차 주간 보고':
    '이번 주 이슈 · 로딩 시간 관련 부정 리뷰가 늘었고, 개선안은 검토 중이다.',
  '서버 점검 결과 보고':
    '점검 이후 로딩 시간이 일시적으로 길어졌다는 문의가 접수되었다.',
  '11월 4주 유저 반응 보고서':
    '급상승 부정 속성 1위 · 로딩 시간 (지난주 14건 → 이번 주 33건)',
  '개선 보고':
    '문제 상황, 원인 분석, 개선안 순서로 정리해요. 로딩 시간 같은 성능 이슈에 쓰기 좋아요.',
};
const searchDates: Record<string, number> = {
  '로딩 시간 최적화 개선 보고': 1201,
  '11월 4주차 주간 보고': 1130,
  '11월 4주 유저 반응 보고서': 1127,
  '서버 점검 결과 보고': 1119,
};

function highlight(text: string, query: string) {
  if (!query) return text;
  return text.split(query).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <mark>{query}</mark>}
      {part}
    </Fragment>
  ));
}

export function Search({
  initial,
  filters = {},
}: {
  initial: string;
  filters?: Record<string, string | undefined>;
}) {
  const [q, Q] = useState(initial);
  const [tab, T] = useState(filters.tab || '전체');
  const [space, setSpace] = useState(filters.space || '');
  const [status, setStatus] = useState(filters.status || '');
  const [sort, setSort] = useState(filters.sort || '최근 수정순');
  const demo = useBoardDocuments('demo');
  const puzzle = useBoardDocuments('block-puzzle');
  const customRaw = useSyncExternalStore(
    subscribe,
    customLibrarySnapshot,
    () => emptyCustomLibrary,
  );
  const customLibrary = JSON.parse(customRaw) as {
    localName: string | null;
    templates: ReturnType<typeof customTemplateSearchEntries>;
  };
  const visibleSpaces =
    customLibrary.localName === null ? sampleIds : [...sampleIds, 'local'];
  const nameOfSpace = (id: string) =>
    id === 'local' ? customLibrary.localName || '내 스페이스' : sampleName(id);
  const query = q.trim();
  const matches = entries
    .map(([kind, title, url]) => {
      const spaceId = url.split('/')[2];
      const docs = spaceId === 'demo' ? demo : puzzle;
      const doc =
        kind === '문서' ? docs.find((d) => d.id === title) : undefined;
      return {
        kind,
        title: doc?.title ?? title,
        url,
        snippet: snippets[title] ?? '',
        status: doc?.status ?? (title === '서버 점검 결과 보고' ? '확정' : ''),
        spaceId,
        date: searchDates[title] ?? 0,
        searchText:
          kind === '템플릿' ? templateSearchText(title) : (doc?.title ?? title),
      };
    })
    .concat(customLibrary.templates)
    .filter(
      (row) =>
        (row.searchText + ' ' + row.snippet).includes(
          row.kind === '템플릿' ? query.replace(/\s*템플릿$/, '') : query,
        ) &&
        (!space || row.spaceId === space) &&
        (!status || status === row.status),
    );
  const found = matches
    .filter((row) => tab === '전체' || row.kind === tab)
    .sort((a, b) =>
      sort === '이름순'
        ? a.title.localeCompare(b.title, 'ko')
        : b.date - a.date,
    );
  return (
    <Workspace title="통합 검색">
      <form className="toolbar searchForm" action="/search">
        <input type="hidden" name="space" value={space} />
        <input type="hidden" name="status" value={status} />
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="tab" value={tab} />
        <SearchIcon size={18} />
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
      <div className="searchControls">
        <Tabs
          items={['전체', '문서', '보고서', '템플릿', '블록', '구성원']}
          value={tab}
          onChange={T}
          label={(kind) =>
            kind +
            ' ' +
            matches.filter((row) => kind === '전체' || row.kind === kind).length
          }
        />
        <div className="searchFilters">
          <select
            aria-label="스페이스 필터"
            value={space}
            onChange={(e) => setSpace(e.target.value)}
          >
            <option value="">모든 스페이스</option>
            {visibleSpaces.map((id) => (
              <option key={id} value={id}>
                {nameOfSpace(id)}
              </option>
            ))}
          </select>
          <select
            aria-label="상태 필터"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">상태</option>
            {['작성한 문서', '검토대기', '확정', '반려'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <select
            aria-label="검색 결과 정렬"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option>최근 수정순</option>
            <option>이름순</option>
          </select>
        </div>
      </div>
      <section className="panel">
        <h2 className="sr-only">검색 결과 {found.length}개</h2>
        <ul className="list">
          {found.map(({ kind, title, url, spaceId, status, snippet }) => (
            <li className="discoveryRow" key={kind + ':' + url + ':' + title}>
              <FileText size={18} />
              <div>
                <h3>
                  <Link href={url}>
                    {highlight(title, query)}
                    {kind === '템플릿' && ' 템플릿'}
                  </Link>
                </h3>
                {snippet && <p>{highlight(snippet, query)}</p>}
                <small>
                  {nameOfSpace(spaceId)}　·　{status || kind}
                </small>
              </div>
            </li>
          ))}
        </ul>
        {!found.length && <p>검색 결과가 없어요.</p>}
      </section>
      <p className="searchNote">내가 볼 수 있는 스페이스와 문서만 검색돼요.</p>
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
              <Fragment key={title}>
                {(i === 0 || i === 4) && (
                  <li className="dayGroup">{i === 0 ? '오늘' : '지난 알림'}</li>
                )}
                <li className="discoveryRow" data-read={read.includes(i)}>
                  {(() => {
                    const Icon = [
                      FileText,
                      Bell,
                      MessageCircle,
                      Undo2,
                      Users,
                      CheckCheck,
                    ][i];
                    return <Icon size={18} />;
                  })()}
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
                    <p>
                      {
                        [
                          '검토를 요청했어요. 문서를 확인해 주세요.',
                          '추천 비율 82%, 지난주보다 4%p 낮아졌어요.',
                          '댓글에서 자세한 내용을 확인해 주세요.',
                          '반려 사유를 확인하고 다시 검토를 요청해 주세요.',
                          '직원 · 클라이언트 개발',
                          '팀장이 문서를 확정했어요.',
                        ][i]
                      }
                    </p>
                  </div>
                  <Link
                    className="notificationAction"
                    href={url}
                    onClick={() => mark([...new Set([...read, i])])}
                  >
                    {
                      [
                        '검토하기',
                        '보고서 보기',
                        '보기',
                        '사유 보기',
                        '보기',
                        '보기',
                      ][i]
                    }
                  </Link>
                </li>
              </Fragment>
            ),
        )}
      </ul>
      {tab === '읽지 않음' && read.length === alerts.length && (
        <p>읽지 않은 알림이 없어요.</p>
      )}
    </Workspace>
  );
}
