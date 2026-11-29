'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  documentSchema,
  listingSchema,
  readSchema,
  templatesSchema,
  type User,
  type Template,
  type TreeItem,
} from '@paperbird/schemas';
import { DocumentView } from './DocumentView';
import { TemplateCard, DocumentTree } from './DocumentParts';
import { request } from './client';
import { Button, Input, Menu, Tooltip } from './UI';
import { Gallery } from './Gallery';
import {
  PanelLeft,
  Search,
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
} from 'lucide-react';
import * as css from './workspace.css';
const roles = {
  member: '팀원',
  lead: '팀장',
  executive: '임원',
  admin: '관리자',
} as const;
export default function Workspace() {
  const [role, setRole] = useState<User['role']>('member');
  return (
    <div className={css.layout}>
      <WorkspaceContent key={role} role={role} setRole={setRole} />
    </div>
  );
}
function WorkspaceContent({
  role,
  setRole,
}: {
  role: User['role'];
  setRole: (r: User['role']) => void;
}) {
  const user = { id: 'demo-' + role, role, workspace_id: 'studio' };
  const [view, setView] = useState('home'),
    [id, setId] = useState(''),
    [preview, setPreview] = useState<Template | null>(null),
    [search, setSearch] = useState(''),
    [gallery, setGallery] = useState(false),
    [sidebar, setSidebar] = useState(false),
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
  const qc = useQueryClient();
  const prefix = ['workspace', user.id];
  const catalog = useQuery({
    queryKey: [...prefix, 'templates'],
    queryFn: () => request(user, '/templates', templatesSchema),
  });
  const tree = useQuery({
    queryKey: [...prefix, 'tree'],
    queryFn: () => request(user, '/documents/tree', listingSchema),
  });
  const mine = useQuery({
    queryKey: [...prefix, 'mine'],
    enabled: view === 'mine' || view === 'home',
    queryFn: () => request(user, '/documents/mine', listingSchema),
  });
  const current = useQuery({
    queryKey: [...prefix, 'doc', id],
    enabled: !!id && view === 'doc',
    queryFn: () => request(user, '/documents/' + id, readSchema),
  });
  const items = (tree.data ?? []).filter(
    (d): d is TreeItem => 'document_id' in d,
  );
  function open(id: string) {
    setId(id);
    setView('doc');
    setTreeActions(false);
    setSearch('');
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
      request(user, '/documents', documentSchema, 'POST', {
        template_id,
        parent_id,
      }),
    onSuccess: (d) => {
      qc.setQueryData([...prefix, 'doc', d.document_id], d);
      void qc.invalidateQueries({ queryKey: prefix });
      setPreview(null);
      setGallery(false);
      open(d.document_id);
    },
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
  ];
  function showGallery(t: Template | null = null) {
    setPreview(t);
    setGallery(true);
    setSearch('');
  }
  function navigate(key: string) {
    if (key === 'gallery') showGallery();
    else {
      setView(key);
      setSearch('');
    }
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
  const term = search.trim().toLowerCase();
  const matches = items
      .filter((d) => d.title.toLowerCase().includes(term))
      .slice(0, 5),
    templateMatches = (catalog.data ?? [])
      .filter((t) => t.name.toLowerCase().includes(term))
      .slice(0, 4);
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
          <strong>{d.title || '제목 없는 문서'}</strong>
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
        <div
          className={css.searchBox}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setSearch('');
          }}
        >
          <Search size={17} />
          <Input
            aria-label="전역 검색"
            placeholder="문서와 템플릿 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearch('');
              if (e.key === 'Enter') {
                if (matches[0]) open(matches[0].document_id);
                else if (templateMatches[0]) showGallery(templateMatches[0]);
              }
            }}
          />
          {term && (
            <div className={css.results}>
              {matches.map((d) => (
                <Button
                  key={d.document_id}
                  className={css.navItem}
                  onClick={() => open(d.document_id)}
                >
                  <FileText size={15} />
                  {d.title}
                </Button>
              ))}
              {templateMatches.map((t) => (
                <Button
                  key={t.id}
                  className={css.navItem}
                  onClick={() => showGallery(t)}
                >
                  <LayoutTemplate size={15} />
                  {t.name}
                </Button>
              ))}
              {!matches.length && !templateMatches.length && (
                <p>검색 결과가 없습니다.</p>
              )}
            </div>
          )}
        </div>
        {role !== 'admin' && (
          <Button
            variant={activeDoc?.status === 'confirmed' ? 'solid' : 'primary'}
            onClick={() => showGallery()}
          >
            <Plus size={16} />
            만들기
          </Button>
        )}
        <Menu
          label="계정 메뉴"
          trigger={
            <>
              <UserRound size={16} />
              {roles[role]}
              <ChevronDown size={13} />
            </>
          }
          note="#27 연결 전 임시"
          choices={Object.entries(roles).map(([key, label]) => ({
            label,
            active: key === role,
            run: () => setRole(key as User['role']),
          }))}
        />
      </header>
      <div className={css.split}>
        <aside
          className={
            css.side +
            ' ' +
            (sidebar ? css.collapsed + ' ' + css.mobileOpen : '')
          }
        >
          <div className={css.sideTitle}>
            <span className={css.tile}>
              <Layers size={19} />
            </span>
            <div>
              <strong>개발 스튜디오</strong>
              <p className={css.small}>워크스페이스</p>
            </div>
          </div>
          <nav aria-label="바로가기">
            {nav.map(({ id: key, label, Icon }) => (
              <Button
                key={key}
                className={css.navItem + ' ' + (key === view ? css.active : '')}
                onClick={() => navigate(key)}
              >
                <Icon size={17} />
                {label}
              </Button>
            ))}
          </nav>
          <hr className={css.divider} />
          <div className={css.between}>
            <strong className={css.small}>문서 트리</strong>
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
          {tree.isLoading ? (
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
        </aside>
        <main className={css.main}>
          <div className={css.inner}>
            <nav className={css.crumb} aria-label="현재 위치">
              <Layers size={14} />
              <Button onClick={() => navigate('home')}>개발 스튜디오</Button>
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
            {view === 'doc' ? (
              activeDoc ? (
                <DocumentView
                  key={id}
                  initial={activeDoc}
                  items={items}
                  user={user}
                  createChild={() => create.mutate({ parent_id: id })}
                  removed={() => navigate('home')}
                  showActions={treeActions}
                  clearActions={() => setTreeActions(false)}
                />
              ) : (
                <div className={css.skeleton} aria-label="문서 불러오는 중" />
              )
            ) : view === 'home' ? (
              <>
                <h1>워크스페이스 홈</h1>
                <section className={css.section}>
                  <div className={css.between}>
                    <h2>추천 템플릿</h2>
                    <Button onClick={() => showGallery()}>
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
                      <Button onClick={() => navigate(x.key)}>
                        모두 보기 <ChevronRight size={14} />
                      </Button>
                    </div>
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
                  </section>
                ))}
              </>
            ) : (
              <>
                <div className={css.row}>
                  <FolderOpen size={26} />
                  <h1>{heading}</h1>
                </div>
                <section className={css.section}>
                  {rows(
                    view === 'mine' ? myDocs : recentDocs,
                    '표시할 문서가 없습니다.',
                  )}
                </section>
              </>
            )}
            {[
              tree.error,
              catalog.error,
              create.error,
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
      {gallery && (
        <Gallery
          templates={catalog.data ?? []}
          initial={preview}
          close={() => setGallery(false)}
          create={
            role === 'admin'
              ? undefined
              : (template_id) => create.mutate({ template_id })
          }
          pending={create.isPending}
          loading={catalog.isLoading}
          error={create.error?.message ?? catalog.error?.message}
        />
      )}
    </>
  );
}
