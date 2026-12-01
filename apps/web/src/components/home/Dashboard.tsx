'use client';
import { ChevronRight, ArrowRight } from 'lucide-react';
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
                                spaceBase(space) +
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
                  onClick={() =>
                    router.push(spaceBase(selected) + '/reports/week4')
                  }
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
                            ? spaceBase(i) + '/reports/week4'
                            : base + '/docs/' + encodeURIComponent(r),
                        )
                      }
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
