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
  const [view, setView] = useState('gallery'),
    [id, setId] = useState(''),
    [preview, setPreview] = useState<Template | null>(null),
    [search, setSearch] = useState(''),
    [category, setCategory] = useState(''),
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
    enabled: view === 'mine',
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
      open(d.document_id);
    },
  });
  const list =
    view === 'recent'
      ? recent.flatMap((id) => items.filter((d) => d.document_id === id))
      : (mine.data ?? []);
  return (
    <>
      <aside className={css.side}>
        <strong>PaperBird</strong>
        <h2>워크스페이스</h2>
        <button
          onClick={() => {
            setPreview(null);
            setView('gallery');
          }}
        >
          새 문서 · 템플릿
        </button>
        <button onClick={() => setView('recent')}>최근 문서</button>
        <button onClick={() => setView('mine')}>내 문서</button>
        <h3>문서 트리</h3>
        {role === 'admin' ? (
          tree.data?.map((d, i) => (
            <div key={i}>
              {d.title || '제목 없는 문서'} · {d.authors.join(', ')} ·{' '}
              {d.created_at.slice(0, 10)} / {d.updated_at.slice(0, 10)}
            </div>
          ))
        ) : (
          <DocumentTree items={items} open={open} />
        )}
        <label>
          개발 사용자{' '}
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as User['role'])}
          >
            {Object.entries(roles).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <small>#27 연결 전 임시</small>
      </aside>
      <main className={css.main}>
        {view === 'gallery' ? (
          <>
            <h1>문서 템플릿</h1>
            <div className={css.row}>
              <input
                aria-label="템플릿 검색"
                placeholder="템플릿 검색"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="범주"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">전체 범주</option>
                {[...new Set(catalog.data?.map((t) => t.category))].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              {role !== 'admin' && (
                <button
                  disabled={create.isPending}
                  onClick={() => create.mutate({})}
                >
                  빈 문서 만들기
                </button>
              )}
            </div>
            {preview && (
              <section aria-label="템플릿 미리보기">
                <h2>{preview.name}</h2>
                <p>{preview.description}</p>
                <ul>
                  {preview.sections.map((s) => (
                    <li key={s.id}>
                      {s.heading}
                      {s.required ? ' (필수)' : ''}
                    </li>
                  ))}
                </ul>
                {role !== 'admin' && (
                  <button
                    disabled={create.isPending}
                    onClick={() => create.mutate({ template_id: preview.id })}
                  >
                    이 템플릿으로 작성
                  </button>
                )}
                <button onClick={() => setPreview(null)}>닫기</button>
              </section>
            )}
            <div className={css.grid}>
              {catalog.data
                ?.filter(
                  (t) =>
                    (!category || category === t.category) &&
                    (t.name + ' ' + t.description).includes(search),
                )
                .map((t) => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onSelect={() => setPreview(t)}
                  />
                ))}
            </div>
          </>
        ) : view === 'doc' && current.data && 'sections' in current.data ? (
          <DocumentView
            createChild={() => create.mutate({ parent_id: id })}
            key={id}
            initial={current.data}
            items={items}
            user={user}
          />
        ) : view === 'mine' || view === 'recent' ? (
          <>
            <h1>{view === 'mine' ? '내 문서' : '최근 문서'}</h1>
            {list.length ? (
              list.map((d, i) => (
                <div key={i}>
                  {'document_id' in d && typeof d.document_id === 'string' ? (
                    <button onClick={() => open(String(d.document_id))}>
                      {d.title || '제목 없는 문서'}
                    </button>
                  ) : (
                    d.title
                  )}
                </div>
              ))
            ) : (
              <p>표시할 문서가 없습니다.</p>
            )}
          </>
        ) : (
          <p>문서를 불러오는 중입니다.</p>
        )}
        {[tree.error, catalog.error, create.error, current.error, mine.error]
          .filter(Boolean)
          .map((e, i) => (
            <p key={i} role="alert">
              {e?.message}
            </p>
          ))}
      </main>
    </>
  );
}
