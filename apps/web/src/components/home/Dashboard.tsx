'use client';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import {
  BarChart3,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Undo2,
} from 'lucide-react';
import { AppFrame, Initial } from './AppFrame';
import { UserAvatar } from '../UserAvatar';
import { Button } from '../ui/button';
import { colors, readSpace, readSpaces } from '../workspace/spacePreview';
import { useBoardDocuments } from '../workspace/documentCatalog';
import { useStored, subscribe } from '../workspace/useStored';
import { sampleSpaces, documents } from './sample';
import { templateCatalog } from '../workspace/templateCatalog';
import { Box } from './styles';
import '../../styles/dashboard.css';
export type HomeState = 'default' | 'empty' | 'no-report';
function Bird({ large = false }: { large?: boolean }) {
  return (
    <span
      className={'homeBird' + (large ? ' large' : '')}
      role="img"
      aria-label="오목이"
    />
  );
}
function WeekStrip() {
  return (
    <Box className="homeWeek">
      <h2>이번 주</h2>
      <div>
        {['월', '화', '수', '목', '금'].map((day, i) => (
          <div key={day}>
            <small>{day}</small>
            <b className={i === 2 ? 'today' : i === 4 ? 'friday' : ''}>
              {[30, 1, 2, 3, 4][i]}
            </b>
            <span>{i === 2 ? '오늘' : i === 4 ? '보고서' : ''}</span>
          </div>
        ))}
      </div>
    </Box>
  );
}
export function Dashboard({
  sample = false,
  state = 'default',
}: {
  sample?: boolean;
  state?: HomeState;
}) {
  const raw = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(readSpace()),
    () => 'null',
  );
  const stored = JSON.parse(raw) as ReturnType<typeof readSpace>;
  const space = sample
    ? sampleSpaces[0]
    : stored
      ? { ...stored, color: colors[stored.color], role: '임원', members: 1 }
      : null;
  const localSpaces = raw !== 'null' ? readSpaces() : [];
  const base = sample ? '/spaces/demo' : '/spaces/' + (stored?.id || 'local');
  const allDocs = useBoardDocuments(sample ? 'demo' : stored?.id || 'local');
  const employee = sample && state !== 'default';
  const empty = sample ? state === 'empty' : allDocs.length === 0;
  const [profile] = useStored('profile', {
    name: '이승열',
    email: 'seungyeol@raongames.io',
  });
  const [stars] = useStored<string[]>(
    (sample ? 'demo' : stored?.id || 'local') + 'templates',
    [],
  );
  const [invited] = useStored<{ emails?: string[] }>(base + '/invite', {});
  const docs = empty ? [] : allDocs;
  const recent =
    sample && !empty
      ? [documents[0], documents[1], documents[2], documents[6]].map((row) => ({
          id: row[0],
          title: row[0],
          status: row[5] === '작성 중' ? '작성한 문서' : row[5],
          space: row[2] === 1 ? '/spaces/block-puzzle' : base,
          hint: row[1],
          label: row[3],
          tone: row[4],
          author: row[7],
        }))
      : docs.slice(0, 4).map((doc) => ({
          ...doc,
          space: base,
          hint: space?.name ?? '',
          label: '문서',
          tone: 'daily',
          author: '이',
        }));
  const todo = empty
    ? []
    : sample
      ? (employee
          ? [documents[6], documents[0]]
          : [documents[3], documents[1]]
        ).map((row) => ({
          id: row[0],
          title: row[0],
          status: row[5] === '작성 중' ? '작성한 문서' : row[5],
          base: row[2] === 1 ? '/spaces/block-puzzle' : base,
        }))
      : docs
          .filter((doc) => ['반려', '작성한 문서'].includes(doc.status))
          .map((doc) => ({ ...doc, base }));
  const url = (doc: { id: string; status: string }, root = base) =>
    root +
    '/docs/' +
    encodeURIComponent(doc.id) +
    (doc.status === '작성한 문서' ? '/edit' : '');
  const steps = [
    {
      text: '첫 문서 만들기',
      done: docs.length > 0,
      href: base + '/docs/new/edit',
    },
    {
      text: '템플릿에 별표 표시하기',
      done: stars.length > 0,
      href: base + '/templates',
    },
    ...(!employee
      ? [
          {
            text: '팀원 초대하기',
            done: !!invited.emails?.length,
            href: base + '/members?invite=1',
          },
        ]
      : []),
  ];
  const onboarding = docs.length <= 2 && steps.some((step) => !step.done);
  const templates = templateCatalog
    .filter((item) => item.author === 'PaperBird' && item.usable !== false)
    .sort((a, b) => b.uses - a.uses)
    .slice(0, 3);
  return (
    <AppFrame
      spaces={space ? [space] : []}
      base={base}
      sample={sample}
      home
      role={employee ? '직원' : '임원'}
    >
      <div className="homeDashboard">
        <header className="homeHeading">
          <div>
            <p>12월 2일 수요일 · 라온게임즈{space ? ' · ' + space.name : ''}</p>
            <h1>
              안녕하세요,{' '}
              {employee
                ? '지호'
                : (profile.name || '이승열').replace(/^이(?=승열)/, '')}
              님
            </h1>
            <p>
              {empty
                ? '아직 쓴 문서가 없어요. 오늘 첫 문서를 시작해 볼까요?'
                : employee
                  ? '반려된 문서 1건과 이어 쓸 문서 1건이 있어요.'
                  : `오늘 검토할 문서 ${todo.length}건이 기다리고 있어요.`}
            </p>
          </div>
          <div className="homeActions">
            <Button asChild variant="outline">
              <Link href={base + '/omok'}>
                <Bird />
                오목이에게 요청
              </Link>
            </Button>
            <Button asChild>
              <Link href={base + '/docs/new/edit'}>
                <Plus size={16} />새 문서
              </Link>
            </Button>
          </div>
        </header>
        <section className="homeSpaces">
          <h2>
            내 스페이스 <small>{sample ? 1 : localSpaces.length}개</small>
          </h2>
          {!sample && localSpaces.length > 1 ? (
            <div className="homeSpaceGrid">
              {localSpaces.map((item) => (
                <Link
                  key={item.id}
                  href={'/spaces/' + (item.id || 'local') + '/board'}
                >
                  <Initial
                    name={item.name}
                    color={colors[item.color]}
                    avatar={item.avatar}
                  />
                  <div>
                    <b>{item.name}</b>
                    <small>임원 · 구성원 1명</small>
                  </div>
                  <ChevronRight size={14} />
                </Link>
              ))}
            </div>
          ) : space ? (
            <Link className="homeSpaceHero" href={base + '/board'}>
              <Initial {...space} />
              <div className="homeSpaceName">
                <b>{space.name}</b>
                <span className={'homeRole ' + (employee ? 'employee' : '')}>
                  {employee ? '직원' : space.role}
                </span>
                <small>
                  {stored?.steamAppId || sample ? 'Steam 게임 · ' : ''}구성원{' '}
                  {space.members}명
                </small>
              </div>
              <div className="homeAvatars">
                {(sample ? ['이', '정', '김', '안'] : ['이']).map((name) => (
                  <UserAvatar key={name} name={name} size="stack" />
                ))}
              </div>
              <div className="homeConfirmed">
                <small>이번 주 확정</small>
                <strong>
                  {sample
                    ? empty
                      ? 0
                      : 3
                    : docs.filter((doc) => doc.status === '확정').length}
                  건
                </strong>
              </div>
              <span className="homeBoardLink">
                보드 열기 <ChevronRight size={16} />
              </span>
            </Link>
          ) : (
            <Box>
              <p>아직 스페이스가 없어요.</p>
              <Link href="/spaces/new">
                스페이스 만들기 <ChevronRight size={14} />
              </Link>
            </Box>
          )}
        </section>
        <div className="homeColumns">
          <div className="homePrimary">
            <Box className="homeTodos">
              <div className="homeSectionHeading">
                <h2>내 할 일</h2>
                {todo.length > 0 && <span>{todo.length}건</span>}
              </div>
              {todo.length ? (
                todo.map((doc, i) => (
                  <Link
                    key={doc.id}
                    className="homeTodo"
                    href={url(doc, doc.base)}
                  >
                    <span
                      className={
                        'homeTodoIcon ' +
                        (doc.status === '반려' ? 'rejected' : '')
                      }
                    >
                      {doc.status === '반려' ? (
                        <Undo2 size={17} />
                      ) : doc.status === '작성한 문서' ? (
                        <Pencil size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </span>
                    <div>
                      <b>{doc.title || '제목 없음'}</b>
                      <small>
                        {doc.status === '반려'
                          ? '반려됐어요 · 근거 보강이 필요해요'
                          : doc.status === '작성한 문서'
                            ? '작성 중 · 12분 전에 저장했어요'
                            : `${i ? '정하린' : '안지호'}님이 검토를 요청했어요`}
                      </small>
                    </div>
                    <time>
                      {employee
                        ? i
                          ? '12분 전'
                          : '어제'
                        : i
                          ? '40분 전'
                          : '2시간 전'}
                    </time>
                  </Link>
                ))
              ) : (
                <div className="homeEmptyTodo">
                  <Bird />
                  <b>지금 할 일이 없어요</b>
                  <p>
                    검토 요청이나 반려된 문서가 생기면 여기에 보여 드릴게요.
                  </p>
                </div>
              )}
            </Box>
            <Box className="homeRecent">
              <div className="homeSectionHeading">
                <h2>최근 문서</h2>
                {recent.length > 0 && (
                  <Link href={base + '/board'}>전체 보기</Link>
                )}
              </div>
              {recent.length ? (
                <div>
                  {recent.map((doc) => (
                    <Link
                      className="homeDocRow"
                      key={doc.id}
                      href={url(doc, doc.space)}
                    >
                      <div>
                        <b>{doc.title || '제목 없음'}</b>
                        <small>{doc.hint || space?.name}</small>
                      </div>
                      <span
                        className="homePill"
                        style={{
                          color: `var(--pb-${doc.tone}-fg)`,
                          background: `var(--pb-${doc.tone}-bg)`,
                        }}
                      >
                        {doc.label}
                      </span>
                      <span className={'homePill status-' + doc.status}>
                        {doc.status === '작성한 문서' ? '작성 중' : doc.status}
                      </span>
                      <UserAvatar name={doc.author} />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="homeEmptyDocs">
                  <Bird large />
                  <h3>문서를 작성해 보러 가요!</h3>
                  <p>
                    템플릿을 고르거나 오목이에게 말만 해도
                    <br />첫 보고서가 금방 만들어져요.
                  </p>
                  <div className="homeActions">
                    <Button asChild variant="outline">
                      <Link href={base + '/templates'}>템플릿 둘러보기</Link>
                    </Button>
                    <Button asChild>
                      <Link href={base + '/omok'}>오목이에게 요청하기</Link>
                    </Button>
                  </div>
                </div>
              )}
            </Box>
          </div>
          <aside className="homeSecondary">
            {!employee && space && (
              <Link
                className="homeReportArrival"
                href={base + '/reports' + (sample ? '/week4' : '')}
              >
                <span>
                  <BarChart3 size={18} />
                </span>
                <div>
                  <b>
                    {sample
                      ? '11월 4주 유저 반응 보고서가 도착했어요'
                      : '다음 보고서는 금요일 18:00에 도착해요'}{' '}
                    {sample && <em>NEW</em>}
                  </b>
                  <small>{space.name} · 금요일 18:00 전달</small>
                </div>
                <strong>{sample ? '열어보기' : 'D-2'}</strong>
              </Link>
            )}
            <WeekStrip />
            {onboarding ? (
              <Box className="homeGettingStarted">
                <div className="homeSectionHeading">
                  <h2>시작하기</h2>
                  <small>
                    {steps.filter((step) => step.done).length} / {steps.length}
                  </small>
                </div>
                {steps.map((step) => (
                  <Link key={step.text} href={step.href}>
                    <span
                      className={step.done ? 'done' : ''}
                      aria-label={step.done ? '완료' : '미완료'}
                    >
                      {step.done ? '✓' : ''}
                    </span>
                    {step.text}
                    <ChevronRight size={14} />
                  </Link>
                ))}
              </Box>
            ) : (
              <Box className="homeNews">
                <div className="homeSectionHeading">
                  <h2>소식</h2>
                  <Link href="/notifications">모두 보기</Link>
                </div>
                {sample ? (
                  (employee
                    ? [
                        '정하린 팀장이 11월 3주 보고서를 확정했어요',
                        '서버 점검 공지 개선 보고가 반려됐어요',
                      ]
                    : [
                        '정하린 팀장이 11월 3주 보고서를 확정했어요',
                        '안지호님이 검토를 요청했어요',
                        '블록퍼즐 유저 반응 보고서가 전달됐어요',
                      ]
                  ).map((text, i) => (
                    <Link key={text} href="/notifications">
                      <i />
                      <span>{text}</span>
                      <time>{['어제', '2시간 전', '금 18:00'][i]}</time>
                    </Link>
                  ))
                ) : (
                  <p>새 소식이 없어요</p>
                )}
              </Box>
            )}
          </aside>
        </div>
        <section className="homeQuick">
          <h2>바로 시작</h2>
          <div>
            <Link className="homeSuggestion" href={base + '/omok'}>
              <Bird />
              <span>
                <b>
                  {empty
                    ? '첫 주간 보고, 오목이와 같이 써 볼까요?'
                    : '지난주 주간 보고를 바탕으로 이번 주 초안을 만들어 볼까요?'}
                </b>
                <small>오목이에게 요청하기 →</small>
              </span>
            </Link>
            {templates.map((item) => (
              <Link
                key={item.id}
                className="homeTemplateTile"
                href={base + '/templates?q=' + item.id}
              >
                <span
                  className="homePill"
                  style={{ color: item.color, background: item.background }}
                >
                  {item.label}
                </span>
                <b>{item.name} 쓰기</b>
                <small>사용 {item.uses}회</small>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppFrame>
  );
}
