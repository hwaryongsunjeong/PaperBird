const pages = {
  home: 'home',
  recent: 'recent',
  mine: 'mine',
  gallery: 'templates',
  kanban: 'kanban',
} as const;
export type View = keyof typeof pages | 'doc' | 'space';

export function workspacePath(view: View, space = 'default', document = '') {
  const base = '/app/spaces/' + encodeURIComponent(space);
  if (view === 'doc') return '/app/documents/' + encodeURIComponent(document);
  if (view === 'space') return base;
  return (
    (space === 'default' && view !== 'kanban' ? '/app' : base) +
    '/' +
    pages[view]
  );
}

export function workspaceRoute(parts: string[]) {
  const [group, id, page] = parts;
  if (group === 'documents' && id && parts.length === 2)
    return { view: 'doc', space: 'default', id } as const;
  const scoped = group === 'spaces';
  if (scoped ? !id || parts.length > 3 : parts.length !== 1) return null;
  if (scoped && !page) return { view: 'space', space: id, id: '' } as const;
  const view = (Object.keys(pages) as (keyof typeof pages)[]).find(
    (key) => pages[key] === (scoped ? page : group),
  );
  return view ? { view, space: scoped ? id : 'default', id: '' } : null;
}
