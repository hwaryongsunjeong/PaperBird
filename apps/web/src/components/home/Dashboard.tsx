'use client';
import {
  House,
  Columns3,
  File,
  Users,
  Settings,
  PanelLeftClose,
  ChevronUp,
  ChevronRight,
  Bell,
  CircleHelp,
  Search,
  ArrowUpToLine,
  ArrowRight,
  Menu as MenuIcon,
  Layers,
} from 'lucide-react';
import { Menu } from '../workspace/Menu';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, useSyncExternalStore } from 'react';
import { colors, readSpace } from '../../app/onboarding/space/preview';
import { sampleSpaces, documents, reactions, reports } from './sample';
import {
  Shell,
  Side,
  Main,
  Rail,
  Spaces,
  Card,
  Badge,
  Columns,
  Box,
} from './styles';
const subscribe = () => () => {};
function Mark() {
  return <Image src="/images/bird-emblem.webp" width={32} height={24} alt="" />;
}
function Initial({
  name,
  color,
  small = false,
}: {
  name: string;
  color: string;
  small?: boolean;
}) {
  return (
    <Badge
      aria-hidden
      style={{
        background: color,
        ...(small
          ? { width: 26, height: 26, borderRadius: 8, fontSize: 10 }
          : {}),
      }}
    >
      {Array.from(name).slice(0, 2).join('')}
    </Badge>
  );
}
export function Dashboard({ sample = false }: { sample?: boolean }) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const stored = ready && !sample ? readSpace() : null;
  const spaces = sample
    ? sampleSpaces
    : stored
      ? [
          {
            name: stored.name,
            color: colors[stored.color],
            role: '임원',
            members: 1,
          },
        ]
      : [];
  const [selected, setSelected] = useState(0),
    [compact, setCompact] = useState(false);
  const router = useRouter();
  const main = useRef<HTMLElement>(null);
  const base = stored ? '/spaces/local' : '/spaces/demo';
  const sections: Record<string, string> = {
    템플릿: 'templates',
    블록: 'blocks',
    '전달받은 보고서': 'reports',
    '구성원 보기': 'members',
    관리: 'settings',
    초대: 'members?invite=1',
  };
  const menuDialog = useRef<HTMLDialogElement>(null);
  const reaction = sample ? reactions[selected] : undefined;
  return (
    <Shell data-compact={compact}>
      <Side aria-label="사이드바">
        <header>
          <Mark />
          <strong className="wide">PaperBird</strong>
          <button
            type="button"
            aria-label="사이드바 너비 전환"
            aria-expanded={!compact}
            onClick={() => setCompact((v) => !v)}
          >
            <PanelLeftClose size={18} />
          </button>
        </header>
        <div className="workspace">
          {spaces[0] ? (
            <>
              <Initial {...spaces[0]} />
              <div className="wide">
                <b>{spaces[0].name}</b>
                <small>스페이스{sample ? ' · 라온게임즈' : ''}</small>
              </div>
            </>
          ) : (
            <>
              <span aria-hidden>
                <Layers size={18} />
              </span>
              <span className="wide">내 스페이스</span>
            </>
          )}
        </div>
        <nav aria-label="홈 메뉴">
          <Link
            href={sample ? '/preview/home' : '/'}
            aria-label="홈"
            className="navitem active"
            aria-current="page"
          >
            <House size={18} /> <span className="wide">홈</span>
          </Link>
          <Link href={base + '/board'} className="navitem" title="보드">
            <Columns3 size={18} /> <span className="wide">보드</span>
          </Link>
          {[
            ['문서', '템플릿', '블록', '전달받은 보고서'],
            ['멤버', '구성원 보기', '관리', '초대'],
          ].map(([label, ...items]) => (
            <details open key={label}>
              <summary aria-label={label}>
                {label === '문서' ? <File size={18} /> : <Users size={18} />}
                <span className="wide">{label}</span>
                <ChevronUp className="disclosure wide" size={14} />
              </summary>
              <div className="wide">
                {items.map((i) => (
                  <p key={i}>
                    <Link href={base + '/' + sections[i]}>
                      {i}
                      {(i === '관리' || i === '초대') && (
                        <small className="adminTag">관리자</small>
                      )}
                    </Link>
                  </p>
                ))}
              </div>
            </details>
          ))}
          <Link href={base + '/settings'} className="navitem" title="설정">
            <Settings size={18} /> <span className="wide">설정</span>
          </Link>
        </nav>
        <Link className="profile" href="/me">
          <span className="profileAvatar" aria-hidden>
            이
          </span>
          <div className="wide">
            <b>{sample ? '이승열' : '내 정보'}</b>
            {sample && <small>seungyeol@raongames.io</small>}
          </div>
          {sample && <small className="roleTag wide">임원</small>}
        </Link>
      </Side>
      <Main ref={main}>
        <button
          className="menuToggle"
          onClick={() => menuDialog.current?.showModal()}
        >
          <MenuIcon size={17} /> 메뉴
        </button>
        <dialog ref={menuDialog} aria-label="전체 메뉴">
          <Menu space={stored ? 'local' : 'demo'} />
          <button onClick={() => menuDialog.current?.close()}>닫기</button>
        </dialog>
        <header>
          <p>
            {sample
              ? '11월 30일 월요일 · 라온게임즈'
              : ready &&
                new Intl.DateTimeFormat('ko-KR', {
                  month: 'long',
                  day: 'numeric',
                  weekday: 'long',
                  timeZone: 'Asia/Seoul',
                }).format(new Date())}
          </p>
          <h1>{sample ? '안녕하세요, 승열님' : '홈'}</h1>
        </header>
        <section>
          <h2>
            내 스페이스　<small>{spaces.length}개</small>
          </h2>
          {!ready && !sample ? (
            <p role="status">스페이스를 불러오는 중이에요.</p>
          ) : spaces.length ? (
            <Spaces>
              {spaces.map((space) => (
                <Card
                  key={space.name}
                  onClick={() => router.push(base + '/board')}
                >
                  <Initial {...space} />
                  <div>
                    <b>{space.name}</b>
                    <small>
                      {space.role} · 구성원 {space.members}명
                    </small>
                  </div>
                  <i aria-hidden>
                    <ChevronRight size={16} />
                  </i>
                </Card>
              ))}
            </Spaces>
          ) : (
            <Box>
              <p className="empty">아직 스페이스가 없어요</p>
              <Link href="/onboarding/space">스페이스 만들기</Link>
            </Box>
          )}
        </section>
        <Columns>
          <Box>
            <h2>최근 문서</h2>
            <div className="table">
              <table>
                <thead>
                  <tr>
                    {['제목', '스페이스', '유형', '상태', '작성', '날짜'].map(
                      (col) => (
                        <th key={col} scope="col">
                          {col}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {sample ? (
                    documents.map(
                      ([
                        title,
                        hint,
                        space,
                        label,
                        tag,
                        status,
                        state,
                        author,
                      ]) => (
                        <tr key={title}>
                          <td>
                            <button
                              className="textButton"
                              onClick={() =>
                                router.push(
                                  base +
                                    '/docs/' +
                                    encodeURIComponent(title) +
                                    (state === 'draft' ? '/edit' : ''),
                                )
                              }
                            >
                              {title}
                            </button>
                            {hint && <small>{hint}</small>}
                          </td>
                          <td>
                            <Initial {...sampleSpaces[space]} small />{' '}
                            {sampleSpaces[space].name}
                          </td>
                          <td>
                            <span
                              className="pill"
                              style={{
                                background: 'var(--pb-' + tag + '-bg)',
                                color: 'var(--pb-' + tag + '-fg)',
                              }}
                            >
                              {label}
                            </span>
                          </td>
                          <td>
                            <span
                              className="pill"
                              style={{
                                background: 'var(--pb-' + state + '-bg)',
                                color: 'var(--pb-' + state + '-fg)',
                              }}
                            >
                              {status}
                            </span>
                          </td>
                          <td>
                            <span
                              className="avatar"
                              style={{
                                background:
                                  'var(--pb-avatar-' +
                                  ({ 정: 'jeong', 김: 'kim', 안: 'an' }[
                                    author as string
                                  ] || 'lee') +
                                  ')',
                              }}
                            >
                              {author}
                            </span>
                          </td>
                          <td>11/27</td>
                        </tr>
                      ),
                    )
                  ) : (
                    <tr>
                      <td colSpan={6}>아직 최근 문서가 없어요.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Box>
          <div className="right">
            <Box>
              <div className="heading">
                <h2>이번 주 유저 반응</h2>
                {spaces.length > 0 && (
                  <select
                    aria-label="유저 반응 스페이스"
                    value={selected}
                    onChange={(e) => setSelected(Number(e.target.value))}
                  >
                    {spaces.map((s, i) => (
                      <option key={s.name} value={i}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {reaction ? (
                <>
                  <div className="score">
                    <strong>{reaction.score}%</strong>
                    <div>
                      <small>
                        11월 4주 · Steam 추천 비율 · 리뷰 {reaction.reviews}건
                      </small>
                      <br />
                      <span className="delta">
                        지난주 대비 {reaction.change < 0 ? '▼' : '▲'}{' '}
                        {Math.abs(reaction.change)}%p
                      </span>
                    </div>
                  </div>
                  {reaction.values.map((v, i) => (
                    <div key={i} className="bar">
                      <span>{['콘텐츠', '그래픽', '최적화', '버그'][i]}</span>
                      <div className="track">
                        <span
                          className="fill"
                          style={{
                            width: v + '%',
                            background:
                              i < 2
                                ? 'var(--pb-success)'
                                : 'var(--pb-improvement-fg)',
                          }}
                        />
                      </div>
                      <b>{v}%</b>
                    </div>
                  ))}
                  <button
                    className="action"
                    onClick={() => router.push(base + '/reports/week4')}
                  >
                    보고서 열기 <ArrowRight size={16} />
                  </button>
                </>
              ) : (
                <p className="empty">아직 유저 반응 보고서가 없어요.</p>
              )}
            </Box>
            <Box style={{ background: 'var(--pb-surface-muted)', flex: 1 }}>
              <div className="heading">
                <h2>새로 전달된 보고서</h2>
                {sample && (
                  <Link className="reportLink" href={base + '/reports'}>
                    전달받은 보고서
                  </Link>
                )}
              </div>
              {sample ? (
                <ul className="reports">
                  {reports.map((r, i) => (
                    <li key={r}>
                      <button
                        className="textButton"
                        onClick={() =>
                          router.push(
                            i < 2
                              ? base + '/reports/week4'
                              : base + '/docs/' + encodeURIComponent(r),
                          )
                        }
                      >
                        <b>{r}</b>
                        <small>
                          {i === 1
                            ? sampleSpaces[1].name
                            : sampleSpaces[0].name}{' '}
                          · {i < 2 ? '자동 생성' : '정하린 팀장'}
                        </small>
                      </button>
                      <small style={{ marginLeft: 'auto' }}>
                        {i < 2 ? '금 18:00' : '11/27'}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty">아직 전달받은 보고서가 없어요.</p>
              )}
            </Box>
          </div>
        </Columns>
      </Main>
      <Rail aria-label="도구">
        <Link className="tool" href="/notifications" aria-label="알림">
          <Bell size={19} />
        </Link>
        <Link className="tool brand" href={base + '/omok'} aria-label="오목이">
          <span className="mascot" aria-hidden />
        </Link>
        <Link className="tool" href="/guide" aria-label="사용 가이드">
          <CircleHelp size={18} />
        </Link>
        <Link className="tool" href="/search" aria-label="통합 검색">
          <Search size={18} />
        </Link>
        <button
          type="button"
          aria-label="맨 위로"
          onClick={() => main.current?.scrollTo({ top: 0 })}
        >
          <ArrowUpToLine size={18} />
        </button>
      </Rail>
    </Shell>
  );
}
