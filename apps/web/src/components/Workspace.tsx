'use client';
import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  documentSchema,
  listingSchema,
  readSchema,
  templatesSchema,
  type Account,
  roleLabels as roles,
  logoutSchema,
  type Template,
  type TreeItem,
} from '@paperbird/schemas';
import { DocumentView } from './DocumentView';
import { TemplateCard, DocumentTree } from './DocumentParts';
import { request } from './client';
import { Button, Input, Menu, Tooltip } from './UI';
import { TemplatePage } from './TemplatePage';
import { SpaceList, SpaceIcon } from './SpaceList';
import {
  spaceSchema,
  spacesSchema,
  favoriteIdsSchema,
} from '@paperbird/schemas';
import { Protected } from './Session';
import { usePathname, useRouter } from 'next/navigation';
import { workspaceRoute, workspacePath, type View } from './routes';
import { Settings } from 'lucide-react';
import {
  PanelLeft,
  Plus,
  ChevronDown,
  ChevronRight,
  Layers,
  House,
  Clock3,
  Files,
  LayoutTemplate,
  FileText,
  ArrowUpRight,
  UserRound,
  FolderOpen,
  SlidersHorizontal,
} from 'lucide-react';
import * as css from './workspace.css';
export const clampSidebar = (width: number) =>
  Math.min(500, Math.max(200, width));
export default function Workspace() {
  return (
    <Protected>
      {(user) => (
        <div className={css.layout}>
          <WorkspaceContent key={user.id} user={user} />
        </div>
      )}
    </Protected>
  );
}
function WorkspaceContent({ user }: { user: Account }) {
  const { role } = user;
  const router = useRouter();
  const path = usePathname();
  const {
    view,
    space: spaceId,
    id,
  } = workspaceRoute(path.split('/').slice(2).map(decodeURIComponent))!;
  const [preview, setPreview] = useState<Template | null>(null),
    [width, setWidth] = useState(320),
    [treeFilter, setTreeFilter] = useState(''),
    [recentFilter, setRecentFilter] = useState(''),
    [recentKind, setRecentKind] = useState('전체'),
    [sidebar, setSidebar] = useState(false),
    [filterVisible, setFilterVisible] = useState(true),
    [spacesOpen, setSpacesOpen] = useState(true),
    [treeActions, setTreeActions] = useState(false),
    [recent, setRecent] = useState<string[]>(() => {
      if (typeof window === 'undefined') return [];
      try {
        const value: unknown = JSON.parse(
          localStorage.getItem('recent:' + user.workspace_id + ':' + user.id) ??
            '[]',
        );
        return Array.isArray(value)
          ? value.filter((id): id is string => typeof id === 'string')
          : [];
      } catch {
        return [];
      }
    });
  const dragOffset = useRef<number | null>(null);
  const qc = useQueryClient();
  const prefix = ['workspace', user.id];
  const catalog = useQuery({
    queryKey: [...prefix, 'templates'],
    queryFn: () => request('/templates', templatesSchema),
  });
  const current = useQuery({
    queryKey: [...prefix, 'doc', id],
    enabled: !!id && view === 'doc',
    queryFn: () => request('/documents/' + id, readSchema),
  });
  const spaces = useQuery({
    queryKey: [...prefix, 'spaces'],
    queryFn: () => request('/spaces', spacesSchema),
  });
  const effectiveId =
    view === 'doc' && current.data && 'space_id' in current.data
      ? current.data.space_id
      : spaceId;
  const space = spaces.data?.find((s) => s.space_id === effectiveId);
  function openSpace(id: string) {
    window.history.pushState(null, '', workspacePath('space', id));
    setTreeFilter('');
  }
  const fav = useQuery({
    queryKey: [...prefix, 'favorites'],
    queryFn: () => request('/templates/favorites', favoriteIdsSchema),
  });
  const star = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) =>
      request(
        '/templates/' + id + '/favorite',
        favoriteIdsSchema,
        on ? 'PUT' : 'DELETE',
      ),
    onSuccess: (ids) => {
      qc.setQueryData([...prefix, 'favorites'], ids);
    },
  });
  const tree = useQuery({
    queryKey: [...prefix, 'tree', effectiveId],
    queryFn: () =>
      request(
        '/documents/tree?space_id=' + encodeURIComponent(effectiveId),
        listingSchema,
      ),
  });
  const mine = useQuery({
    queryKey: [...prefix, 'mine', effectiveId],
    enabled: view === 'mine' || view === 'home',
    queryFn: () =>
      request(
        '/documents/mine?space_id=' + encodeURIComponent(effectiveId),
        listingSchema,
      ),
  });
  const items = (tree.data ?? []).filter(
    (d): d is TreeItem => 'document_id' in d,
  );
  function open(id: string) {
    window.history.pushState(null, '', workspacePath('doc', effectiveId, id));
    setTreeActions(false);
    const next = [id, ...recent.filter((x) => x !== id)].slice(0, 25);
    setRecent(next);
    try {
      localStorage.setItem(
        'recent:' + user.workspace_id + ':' + user.id,
        JSON.stringify(next),
      );
    } catch {
      /* 브라우저 저장소가 차단되면 현재 세션만 사용한다. */
    }
  }
  const create = useMutation({
    mutationFn: ({
      template_id = null,
      parent_id = null,
    }: {
      template_id?: string | null;
      parent_id?: string | null;
    }) =>
      request('/documents', documentSchema, 'POST', {
        space_id: effectiveId,
        template_id,
        parent_id,
      }),
    onSuccess: (d) => {
      qc.setQueryData([...prefix, 'doc', d.document_id], d);
      void qc.invalidateQueries({ queryKey: prefix });

      open(d.document_id);
    },
  });

  const move = useMutation({
    mutationFn: ({ source, target }: { source: string; target: string }) =>
      request('/documents/' + source + '/move', documentSchema, 'PATCH', {
        parent_id: target,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: prefix }),
  });
  const recentDocs = recent.flatMap((id) =>
    items.filter((d) => d.document_id === id),
  );
  const myDocs = (mine.data ?? []).filter(
    (d): d is TreeItem => 'document_id' in d,
  );
  const nav = [
    { id: 'home', label: '홈', Icon: House },
    { id: 'recent', label: '최근 문서', Icon: Clock3 },
    { id: 'mine', label: '내 문서', Icon: Files },
    { id: 'gallery', label: '템플릿', Icon: LayoutTemplate },
  ] as const;
  function showGallery(t: Template | null = null) {
    setPreview(t);
    if (role === 'admin') {
      navigate('gallery');
      return;
    }
    create.mutate({ template_id: t?.id });
  }
  function navigate(key: View) {
    window.history.pushState(null, '', workspacePath(key, effectiveId));
  }
  const ancestors: TreeItem[] = [];
  let cursor = items.find((x) => x.document_id === id);
  while (cursor) {
    ancestors.unshift(cursor);
    cursor = items.find((x) => x.document_id === cursor?.parent_id);
  }
  const activeDoc =
    view === 'doc' && current.data && 'sections' in current.data
      ? current.data
      : null;
  function rows(values: TreeItem[], empty: string) {
    return values.length ? (
      values.map((d) => (
        <button
          className={css.docRow}
          key={d.document_id}
          onClick={() => open(d.document_id)}
        >
          <span className={css.tile}>
            <FileText size={17} />
          </span>
          <span>
            <strong>{d.title || '제목 없는 문서'}</strong>
            <small className={css.location}>{space?.name}</small>
          </span>
          <time className={css.push + ' ' + css.small}>
            {d.updated_at.slice(0, 10)}
          </time>
        </button>
      ))
    ) : (
      <p className={css.empty}>{empty}</p>
    );
  }
  const heading = nav.find((n) => n.id === view)?.label ?? '문서';
  return (
    <>
      <header className={css.gnb}>
        <Tooltip label="사이드바 전환">
          <Button
            variant="icon"
            aria-label="사이드바 전환"
            onClick={() => setSidebar(!sidebar)}
          >
            <PanelLeft size={19} />
          </Button>
        </Tooltip>
        <Button className={css.brand} onClick={() => navigate('home')}>
          PaperBird
        </Button>
        {role !== 'admin' && (
          <Menu
            label="만들기"
            variant="primary"
            trigger={
              <>
                <Plus size={16} />
                만들기
              </>
            }
            choices={[
              { label: '문서 페이지', run: () => showGallery() },
              {
                label: '템플릿으로 시작',
                run: () => navigate('gallery'),
              },
            ]}
          />
        )}
        <span className={css.push} />
        <Menu
          label="환경 설정"
          variant="icon"
          trigger={<Settings size={17} />}
          choices={[
            { label: '사이드바 전환', run: () => setSidebar(!sidebar) },
          ]}
        />
        <Menu
          label="계정 메뉴"
          trigger={
            <>
              <UserRound size={16} />
              {roles[role]}
              <ChevronDown size={13} />
            </>
          }
          note={user.name + ' · ' + user.email + ' · ' + roles[role]}
          choices={[
            ...(role === 'admin'
              ? [
                  {
                    label: '워크스페이스 관리',
                    run: () => router.push('/app/admin'),
                  },
                ]
              : []),
            {
              label: '로그아웃',
              run: () => {
                void request('/auth/logout', logoutSchema, 'POST')
                  .then(() => location.replace('/'))
                  .catch((e) => window.alert(e.message));
              },
            },
          ]}
        />
      </header>
      <div className={css.split}>
        <aside
          style={{ width }}
          className={
            css.side +
            ' ' +
            (sidebar ? css.collapsed + ' ' + css.mobileOpen : '')
          }
        >
          <nav aria-label="바로가기">
            {nav.map(({ id: key, label, Icon }) => (
              <div key={key} className={css.navLine}>
                <Button
                  className={
                    css.navItem + ' ' + (key === view ? css.active : '')
                  }
                  onClick={() => navigate(key)}
                >
                  <Icon size={17} />
                  {label}
                </Button>
                {key === 'recent' && (
                  <Menu
                    placement="side"
                    label="최근 문서 펼치기"
                    variant="icon"
                    trigger={<ChevronRight size={14} />}
                    note={
                      recentDocs.length ? undefined : '최근 문서가 없습니다.'
                    }
                    choices={recentDocs.slice(0, 6).map((d) => ({
                      id: d.document_id,
                      label: d.title || '제목 없는 문서',
                      run: () => open(d.document_id),
                    }))}
                  />
                )}
              </div>
            ))}
          </nav>
          <Button
            className={css.navItem}
            aria-expanded={spacesOpen}
            onClick={() => setSpacesOpen(!spacesOpen)}
          >
            <Layers size={16} />팀 스페이스 <ChevronDown size={13} />
          </Button>
          <hr className={css.divider} />
          {spacesOpen && (
            <>
              <SpaceList
                spaces={spaces.data ?? []}
                selected={effectiveId}
                open={openSpace}
                create={
                  role === 'admin'
                    ? undefined
                    : async (input) => {
                        const saved = await request(
                          '/spaces',
                          spaceSchema,
                          'POST',
                          input,
                        );
                        await qc.invalidateQueries({
                          queryKey: [...prefix, 'spaces'],
                        });
                        openSpace(saved.space_id);
                      }
                }
              />
              {(view === 'doc' || view === 'space' || view === 'kanban') && (
                <>
                  <div className={css.between}>
                    <strong className={css.small}>문서 트리</strong>
                    <Button
                      variant="icon"
                      aria-label="제목 필터 전환"
                      aria-expanded={filterVisible}
                      onClick={() => {
                        setFilterVisible(!filterVisible);
                        setTreeFilter('');
                      }}
                    >
                      <SlidersHorizontal size={14} />
                    </Button>
                    {role !== 'admin' && (
                      <Button
                        variant="icon"
                        aria-label="문서 추가"
                        onClick={() => showGallery()}
                      >
                        <Plus size={15} />
                      </Button>
                    )}
                  </div>
                  {filterVisible && (
                    <Input
                      aria-label="트리 검색"
                      placeholder="페이지 제목 검색"
                      value={treeFilter}
                      onChange={(e) => setTreeFilter(e.target.value)}
                    />
                  )}
                  {treeFilter ? (
                    items
                      .filter((d) => d.title.includes(treeFilter))
                      .map((d) => (
                        <Button
                          className={css.navItem}
                          key={d.document_id}
                          onClick={() => open(d.document_id)}
                        >
                          {d.title}
                        </Button>
                      ))
                  ) : tree.isLoading ? (
                    <div className={css.skeleton} />
                  ) : role === 'admin' ? (
                    tree.data?.map((d, i) => (
                      <div key={i}>
                        <strong>{d.title || '제목 없는 문서'}</strong>
                        <p className={css.small}>
                          {d.authors.join(', ')} · {d.created_at.slice(0, 10)} /{' '}
                          {d.updated_at.slice(0, 10)}
                        </p>
                      </div>
                    ))
                  ) : items.length ? (
                    <DocumentTree
                      items={items}
                      move={(source, target) => move.mutate({ source, target })}
                      userId={user.id}
                      open={open}
                      current={view === 'doc' ? id : undefined}
                      child={(docId) => create.mutate({ parent_id: docId })}
                      more={(docId) => {
                        open(docId);
                        setTreeActions(true);
                      }}
                    />
                  ) : (
                    <p className={css.small}>아직 문서가 없습니다.</p>
                  )}
                </>
              )}
            </>
          )}
        </aside>
        {!sidebar && (
          <>
            <div
              role="slider"
              tabIndex={0}
              aria-label="사이드바 너비"
              aria-orientation="horizontal"
              aria-valuemin={200}
              aria-valuemax={500}
              aria-valuenow={width}
              className={css.resize}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                dragOffset.current = e.clientX - width;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (dragOffset.current !== null)
                  setWidth(clampSidebar(e.clientX - dragOffset.current));
              }}
              onLostPointerCapture={() => {
                dragOffset.current = null;
              }}
              onKeyDown={(e) => {
                const next = {
                  Home: 200,
                  End: 500,
                  ArrowLeft: width - 10,
                  ArrowRight: width + 10,
                }[e.key];
                if (next !== undefined) {
                  e.preventDefault();
                  setWidth(clampSidebar(next));
                }
              }}
            />
            <button
              type="button"
              className={css.edgeCollapse}
              aria-label="경계에서 사이드바 접기"
              onClick={() => setSidebar(true)}
            >
              ‹
            </button>
          </>
        )}
        <main
          className={
            css.main +
            (view === 'doc' || view === 'space' ? ' ' + css.docMain : '')
          }
        >
          <div className={css.inner} data-view={view}>
            {view === 'doc' ? (
              activeDoc ? (
                <DocumentView
                  spaceName={space?.name ?? ''}
                  breadcrumb={
                    <nav className={css.crumb} aria-label="현재 위치">
                      <Layers size={14} />
                      <Button onClick={() => navigate('space')}>
                        {space?.name}
                      </Button>
                      {view === 'doc' ? (
                        ancestors.map((d, i) => (
                          <span key={d.document_id} className={css.row}>
                            <ChevronRight size={12} />
                            {i === ancestors.length - 1 ? (
                              d.title || '제목 없는 문서'
                            ) : (
                              <Button onClick={() => open(d.document_id)}>
                                {d.title || '제목 없는 문서'}
                              </Button>
                            )}
                          </span>
                        ))
                      ) : (
                        <>
                          <ChevronRight size={12} />
                          {heading}
                        </>
                      )}
                    </nav>
                  }
                  templates={catalog.data ?? []}
                  suggested={preview}
                  key={id}
                  initial={activeDoc}
                  items={items}
                  user={user}
                  createChild={() => create.mutate({ parent_id: id })}
                  removed={() => navigate('home')}
                  showActions={treeActions}
                  clearActions={() => setTreeActions(false)}
                />
              ) : current.data ? (
                <section className={css.section}>
                  <h1>{current.data.title || '제목 없는 문서'}</h1>
                  <p>
                    작성자 {current.data.authors.join(', ')} ·{' '}
                    {current.data.updated_at.slice(0, 10)} 수정
                  </p>
                </section>
              ) : current.isError ? (
                <p>문서를 열 수 없습니다.</p>
              ) : (
                <div className={css.skeleton} aria-label="문서 불러오는 중" />
              )
            ) : view === 'space' ? (
              <>
                <div className={css.spaceCrumb}>{space?.name}</div>
                <div className={css.spaceBanner} />
                <div className={css.spaceBody}>
                  <div className={css.spaceMark}>
                    {space && <SpaceIcon icon={space.icon} />}
                  </div>
                  <h1>{space?.name}</h1>
                  <section>
                    <h2>스페이스 소개</h2>
                    <p className={css.empty}>{space?.description}</p>
                  </section>
                  <div className={css.row}>
                    {role !== 'admin' && (
                      <Button variant="primary" onClick={() => showGallery()}>
                        문서 만들기
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      onClick={() => navigate('kanban')}
                    >
                      관련 문서 보기
                    </Button>
                  </div>
                  <section>
                    <h2>주요 문서</h2>
                    {rows(
                      items
                        .filter((d) => !d.parent_id && d.is_submitted)
                        .slice(0, 5),
                      '게시된 최상위 문서가 없습니다.',
                    )}
                  </section>
                  <section>
                    <h2>최근 변경한 문서</h2>
                    {rows(
                      [...items]
                        .sort((a, b) =>
                          b.updated_at.localeCompare(a.updated_at),
                        )
                        .slice(0, 5),
                      '아직 문서가 없습니다.',
                    )}
                  </section>
                </div>
              </>
            ) : view === 'gallery' ? (
              <TemplatePage
                templates={catalog.data ?? []}
                favorites={fav.data ?? []}
                userId={user.id}
                select={
                  role === 'admin'
                    ? undefined
                    : (id) => create.mutate({ template_id: id })
                }
                star={(id, on) => star.mutate({ id, on })}
                busy={star.isPending || create.isPending}
              />
            ) : view === 'kanban' ? (
              <>
                <Button onClick={() => navigate('space')}>{space?.name}</Button>
                <h1>관련 문서</h1>
                <p>칸반 보드를 준비하고 있습니다.</p>
              </>
            ) : view === 'home' ? (
              <>
                <h2>스튜디오 시작하기</h2>
                <div className={css.grid}>
                  {[
                    {
                      label: '페이지 작성',
                      Icon: FileText,
                      run: () => showGallery(),
                      desc: '새 문서에서 작업을 시작합니다.',
                    },
                    {
                      label: '스페이스 열기',
                      Icon: Layers,
                      run: () => navigate('space'),
                      desc: '팀의 문서 구조를 확인합니다.',
                    },
                    {
                      label: '템플릿 살펴보기',
                      Icon: LayoutTemplate,
                      run: () => navigate('gallery'),
                      desc: '업무에 맞는 문서 형식을 고릅니다.',
                    },
                    {
                      label: '내 문서 열기',
                      Icon: Files,
                      run: () => navigate('mine'),
                      desc: '작성 중인 문서를 이어서 편집합니다.',
                    },
                  ].map(({ Icon, label, run, desc }) => (
                    <button className={css.startCard} key={label} onClick={run}>
                      <span className={css.startArt}>
                        <span className={css.artSheet} aria-hidden>
                          <Icon size={24} />
                          <i />
                          <i />
                          <i />
                        </span>
                      </span>
                      <strong>{label}</strong>
                      <small>{desc}</small>
                      <span className={css.startLink}>
                        {label} <ChevronRight size={12} />
                      </span>
                    </button>
                  ))}
                </div>
                <section className={css.section}>
                  <div className={css.between}>
                    <h2>추천 템플릿</h2>
                    <Button onClick={() => navigate('gallery')}>
                      전체 템플릿 <ArrowUpRight size={15} />
                    </Button>
                  </div>
                  {catalog.isLoading ? (
                    <div className={css.skeleton} />
                  ) : (
                    <div className={css.grid}>
                      {[
                        'weekly-work',
                        'update-results',
                        'one-on-one',
                        'sprint-plan',
                      ]
                        .flatMap(
                          (id) =>
                            catalog.data?.filter((t) => t.id === id) ?? [],
                        )
                        .map((t) => (
                          <TemplateCard
                            key={t.id}
                            template={t}
                            onSelect={() => showGallery(t)}
                          />
                        ))}
                    </div>
                  )}
                </section>
                {[
                  { key: 'recent', label: '최근 문서', data: recentDocs },
                  { key: 'mine', label: '내 문서', data: myDocs },
                ].map((x) => (
                  <section key={x.key} className={css.section}>
                    <div className={css.between}>
                      <h2>{x.label}</h2>
                      <Button
                        onClick={() =>
                          navigate(x.key === 'mine' ? 'mine' : 'recent')
                        }
                      >
                        모두 보기 <ChevronRight size={14} />
                      </Button>
                    </div>
                    <div className={css.recentCards}>
                      {(x.key === 'mine' ? mine : tree).isLoading ? (
                        <div className={css.skeleton} />
                      ) : (
                        rows(
                          x.data.slice(0, 3),
                          x.key === 'mine'
                            ? '작성한 문서가 없습니다.'
                            : '최근에 열어 본 문서가 없습니다.',
                        )
                      )}
                    </div>
                  </section>
                ))}
              </>
            ) : (
              <>
                <div className={css.row}>
                  <FolderOpen size={26} />
                  <h1>{heading}</h1>
                </div>
                <div className={css.row}>
                  <Input
                    aria-label="최근 문서 필터"
                    placeholder="제목으로 필터"
                    value={recentFilter}
                    onChange={(e) => setRecentFilter(e.target.value)}
                  />
                  {['전체', '내가 작성'].map((k) => (
                    <Button
                      key={k}
                      aria-pressed={k === recentKind}
                      onClick={() => setRecentKind(k)}
                    >
                      {k}
                    </Button>
                  ))}
                </div>
                <section className={css.section}>
                  {rows(
                    (view === 'mine' ? myDocs : recentDocs).filter(
                      (d) =>
                        d.title.includes(recentFilter) &&
                        (recentKind === '전체' || d.authors.includes(user.id)),
                    ),
                    '표시할 문서가 없습니다.',
                  )}
                </section>
              </>
            )}
            {[
              star.error,
              spaces.error,
              fav.error,
              tree.error,
              catalog.error,
              create.error,
              move.error,
              current.error,
              mine.error,
            ]
              .filter(Boolean)
              .map((e, i) => (
                <p role="alert" key={i}>
                  {e?.message}
                </p>
              ))}
          </div>
        </main>
      </div>
    </>
  );
}
