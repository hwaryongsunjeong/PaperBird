import { notFound, redirect } from 'next/navigation';
import { Library } from '@/components/workspace/Library';
import { Documents } from '@/components/workspace/Documents';
import { Reports } from '@/components/workspace/Reports';
import { Members, Omok, Board } from '@/components/workspace/Activity';
import { Account } from '@/components/workspace/Account';
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ spaceId: string; view: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { spaceId: space, view } = await params,
    base = '/spaces/' + encodeURIComponent(space);
  const query = Object.fromEntries(
    Object.entries(await searchParams).filter(
      (p): p is [string, string] => typeof p[1] === 'string',
    ),
  );
  const [section, id, action] = view;
  if (section === 'docs' && id === 'new' && action === 'edit')
    redirect(
      base +
        '/docs/' +
        crypto.randomUUID() +
        '/edit?' +
        new URLSearchParams(query),
    );
  if (
    section === 'docs' &&
    id &&
    view.length < 4 &&
    (!action || action === 'edit')
  )
    return (
      <Documents
        key={space + id + action}
        {...{ base, space, id }}
        edit={action === 'edit'}
        params={query}
      />
    );
  if (
    section === 'reports' &&
    view.length <= 2 &&
    (!id || id === 'compare' || /^week[1-4]$/.test(id))
  )
    return <Reports key={id} {...{ base, space, id }} params={query} />;
  if (view.length !== 1) notFound();
  switch (section) {
    case 'blocks':
    case 'templates':
      return (
        <Library
          key={section}
          base={base}
          space={space}
          kind={section}
          initialQuery={query.q || ''}
        />
      );
    case 'board':
      return <Board {...{ space, base }} />;
    case 'members':
      return <Members {...{ space, base }} />;
    case 'omok':
      return <Omok {...{ space, base }} />;
    case 'settings':
      return <Account space={space} />;
    default:
      notFound();
  }
}
