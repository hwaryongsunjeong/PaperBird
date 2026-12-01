'use client';
import { UserAvatar } from '../UserAvatar';
import { ChevronRight, ChevronDown, ArrowRight, Check } from 'lucide-react';
import { AppFrame, Initial } from './AppFrame';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { colors, readSpace } from '../workspace/spacePreview';
import {
  sampleIds,
  sampleSpaces,
  documents,
  reactions,
  reports,
} from './sample';
import { Spaces, Card, Columns, Box } from './styles';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../ui/dropdown-menu';
import { useStored } from '../workspace/useStored';
const subscribe = () => () => {};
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
  const [selected, setSelected] = useState(0);
  const router = useRouter();
  const base = stored ? '/spaces/local' : '/spaces/demo';
  const spaceBase = (index: number) =>
    sample ? '/spaces/' + sampleIds[index] : base;
  const reaction = sample ? reactions[selected] : undefined;
  const [demoRead, markDemoRead] = useStored<string[]>('demo/read-reports', []);
  const [puzzleRead, markPuzzleRead] = useStored<string[]>(
    'block-puzzle/read-reports',
    [],
  );
  const [documentRead, markDocumentRead] = useStored<string[]>(
    'home-read-documents',
    [],
  );
  const documentUrl = (
    title: string,
    space: number,
    tag: string,
    state: string,
  ) =>
    spaceBase(space) +
    (tag === 'reaction'
      ? '/reports/week4'
      : '/docs/' +
        encodeURIComponent(title) +
        (state === 'draft' ? '/edit' : ''));
  function openReport(title: string, index: number) {
    if (index < 2)
      (index === 0 ? markDemoRead : markPuzzleRead)((current) =>
        current.includes('week4') ? current : [...current, 'week4'],
      );
    else
      markDocumentRead((current) =>
        current.includes(title) ? current : [...current, title],
      );
    router.push(
      index < 2
        ? spaceBase(index) + '/reports/week4'
        : base + '/docs/' + encodeURIComponent(title),
    );
  }
  return (
    <AppFrame spaces={spaces} base={base} sample={sample} home>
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
            {spaces.map((space, index) => (
              <Card
                key={space.name}
                onClick={() => router.push(spaceBase(index) + '/board')}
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
          <div
            className="documents-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="최근 문서 표"
          >
            <table>
              <thead>
                <tr>
                  {['제목', '스페이스', '유형', '상태', '작성'].map((col) => (
                    <th key={col} scope="col">
                      {col}
                    </th>
                  ))}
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
                      <tr
                        key={title}
                        data-clickable="true"
                        onClick={(event) => {
                          if (
                            !(event.target as HTMLElement).closest('button, a')
                          )
                            router.push(documentUrl(title, space, tag, state));
                        }}
                      >
                        <td>
                          <button
                            className="textButton"
                            onClick={() =>
                              router.push(documentUrl(title, space, tag, state))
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
                          <UserAvatar name={author} />
                        </td>
                      </tr>
                    ),
                  )
                ) : (
                  <tr>
                    <td colSpan={5}>아직 최근 문서가 없어요.</td>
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="reactionSelect"
                      aria-label={
                        '유저 반응 스페이스: ' + spaces[selected].name
                      }
                    >
                      <Initial {...spaces[selected]} small />
                      {spaces[selected].name}
                      <ChevronDown size={13} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="pb-shell-menu">
                    {spaces.map((space, i) => (
                      <DropdownMenuItem
                        key={space.name}
                        onSelect={() => setSelected(i)}
                      >
                        <Initial {...space} small />
                        {space.name}
                        {selected === i && <Check size={14} />}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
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
                    <span
                      className="delta"
                      data-direction={reaction.change < 0 ? 'down' : 'up'}
                    >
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
                  onClick={() =>
                    router.push(spaceBase(selected) + '/reports/week4')
                  }
                >
                  보고서 열기 <ArrowRight size={16} />
                </button>
              </>
            ) : (
              <p className="empty">아직 받은 보고서가 없어요</p>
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
                  <li
                    key={r}
                    onClick={(event) => {
                      if (!(event.target as HTMLElement).closest('button'))
                        openReport(r, i);
                    }}
                    data-unread={
                      i === 0
                        ? !demoRead.includes('week4')
                        : i === 1
                          ? !puzzleRead.includes('week4')
                          : !documentRead.includes(r)
                    }
                  >
                    <button
                      className="textButton"
                      onClick={() => openReport(r, i)}
                    >
                      <b>{r}</b>
                      <small>
                        {i === 1 ? sampleSpaces[1].name : sampleSpaces[0].name}{' '}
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
    </AppFrame>
  );
}
