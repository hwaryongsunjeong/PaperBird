'use client';
import {
  createContext,
  useContext,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/api/session';
import {
  api,
  ApiError,
  type Account,
  type Space,
  type ServerDocument,
  type Member,
  type CatalogItem,
} from '@/lib/api/client';
import { apiKey } from '@/lib/api/query-client';
import { readAllPages } from '@/lib/api/pagination';
import type {
  SpaceSettings,
  Profile,
} from '@/features/account/model/settingsModel';
import { Button } from '@/components/ui/button';

export const statusLabel = {
  draft: '작성한 문서',
  review: '검토대기',
  approved: '확정',
  rejected: '반려',
} as const;
export const roleLabel: Record<string, string> = {
  admin: '관리자',
  executive: '임원',
  leader: '팀장',
  member: '직원',
};
export const serverId = (id: string) => /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id);
export type PreferenceEntry = {
  spaceId: string;
  id: string;
  kind: 'templates' | 'blocks';
};
export type Preferences = {
  version: number;
  pinnedSpaces: string[];
  favorites: PreferenceEntry[];
  recent: PreferenceEntry[];
  compact: boolean | null;
};
export type ServerEvent = {
  id: string;
  spaceId: string;
  authorId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  kind: 'report' | 'review' | 'team';
  documentId: string | null;
  version: number;
};
export type ServerNotification = {
  id: string;
  spaceId: string;
  documentId: string;
  title: string;
  kind: 'review-request' | 'approve' | 'reject' | 'comment';
  createdAt: string;
  readAt: string | null;
};
export type ProductSpace = Space & { avatar?: string; docs: ServerDocument[] };
export type ProductData = {
  account: Account;
  profile: Profile;
  companyMembers: (Member & { email?: string })[];
  preferences: Preferences;
  events: ServerEvent[];
  notifications: ServerNotification[];
  savePreferences: (
    change: (current: Preferences) => Partial<Preferences>,
  ) => Promise<boolean>;
  spaces: ProductSpace[];
  space?: ProductSpace;
  members: (Member & { email?: string })[];
  templates: CatalogItem[];
  blocks: CatalogItem[];
  refresh: () => Promise<void>;
};
const ProductContext = createContext<ProductData | null>(null);
export const useProduct = () => useContext(ProductContext);

// Only explicit reference routes use browser fixtures. Normal product routes
// never fall back to preview data after an API error or an anonymous response.
export function ProductProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const params = useSearchParams();
  const requestedSpace = path.startsWith('/spaces/')
    ? path.split('/')[2]
    : undefined;
  const preview =
    path.startsWith('/preview/') ||
    params.get('preview') === '1' ||
    (!!requestedSpace &&
      [
        'demo',
        'block-puzzle',
        'prototype',
        'card-battler',
        'puzzle-island',
        'local',
      ].includes(requestedSpace));
  const session = useSession(!preview);
  const client = useQueryClient();
  const [mutationError, setMutationError] = useState('');
  const prefLock = useRef(false);
  const account = session.account;
  const user = account?.user;
  const snapshot = useQuery({
    queryKey: apiKey(
      user?.id ?? 'anonymous',
      'identity',
      '/product/' +
        (requestedSpace ?? 'home') +
        '/' +
        (account?.spaces ?? []).map((s) => s.id + ':' + s.role).join(','),
    ),
    enabled: !preview && !!user,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const spaces: ProductSpace[] = await Promise.all(
        (account?.spaces ?? []).map(async (space) => {
          const settings = await api<SpaceSettings>(
            'identity',
            '/spaces/' + space.id + '/settings',
            { signal },
          );
          const docs =
            space.role === 'admin'
              ? []
              : (
                  await readAllPages<ServerDocument>(
                    '/spaces/' + space.id + '/documents?limit=100',
                    (url) => api('document', url, { signal }),
                  )
                ).items;
          return {
            ...space,
            name: settings.name,
            color: settings.color,
            avatar: settings.avatar,
            docs,
          };
        }),
      );
      const space =
        spaces.find((s) => s.id === requestedSpace) ??
        (!requestedSpace ? spaces[0] : undefined);
      if (requestedSpace && !space)
        throw new Error(
          '접근할 수 없는 스페이스예요. 홈에서 스페이스를 다시 선택해 주세요.',
        );
      const members = space
        ? (
            await readAllPages<Member & { email?: string }>(
              `/companies/${space.companyId}/members?limit=100&spaceId=${space.id}`,
              (url) => api('identity', url, { signal }),
            )
          ).items
        : [];
      const companyMembers = space
        ? (
            await readAllPages<Member & { email?: string }>(
              `/companies/${space.companyId}/members?limit=100`,
              (url) => api('identity', url, { signal }),
            )
          ).items
        : [];
      const profile = await api<Profile>('identity', '/account/profile', {
        signal,
      });
      const [templates, blocks] = space
        ? await Promise.all(
            ['templates', 'blocks'].map(
              async (kind) =>
                (
                  await readAllPages<CatalogItem>(
                    '/spaces/' + space.id + '/' + kind + '?limit=100',
                    (url) => api('document', url, { signal }),
                  )
                ).items,
            ),
          )
        : [[], []];
      const preferences = await api<Preferences>(
        'identity',
        '/account/preferences',
        { signal },
      );
      const notifications = (
        await readAllPages<ServerNotification>(
          '/notifications?limit=100',
          (url) => api('document', url, { signal }),
        )
      ).items;
      const events = (
        await Promise.all(
          spaces.map(
            async (space) =>
              (
                await readAllPages<ServerEvent>(
                  '/spaces/' + space.id + '/events?limit=100',
                  (url) => api('document', url, { signal }),
                )
              ).items,
          ),
        )
      ).flat();
      return {
        profile,
        companyMembers,
        spaces,
        space,
        members,
        templates,
        blocks,
        preferences,
        notifications,
        events,
      };
    },
  });
  if (preview) return children;
  const denied =
    snapshot.error instanceof ApiError &&
    [401, 403, 404].includes(snapshot.error.status);
  if (!user || !snapshot.data || denied)
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-5 p-8">
        <h1 className="text-2xl font-bold">PaperBird</h1>
        <p role={session.isError || snapshot.isError ? 'alert' : 'status'}>
          {session.error?.message ||
            snapshot.error?.message ||
            (account && !user
              ? '로그인하고 팀의 문서를 확인해 주세요.'
              : '워크스페이스를 불러오고 있어요.')}
        </p>
        {account && !user ? (
          <Button asChild>
            <Link href="/login">로그인</Link>
          </Button>
        ) : (
          (session.isError || snapshot.isError) && (
            <Button
              onClick={() => {
                void session.refetch();
                void snapshot.refetch();
              }}
            >
              다시 연결
            </Button>
          )
        )}
        <Link href="/">홈으로</Link>
      </main>
    );
  return (
    <ProductContext.Provider
      key={user.id}
      value={{
        account,
        ...snapshot.data,
        savePreferences: async (change) => {
          if (prefLock.current) return false;
          prefLock.current = true;
          setMutationError('');
          try {
            const current = await api<Preferences>(
              'identity',
              '/account/preferences',
            );
            const allowed = new Set(account.spaces?.map((s) => s.id));
            const patch = change({
              ...current,
              pinnedSpaces: current.pinnedSpaces.filter((id) =>
                allowed.has(id),
              ),
              favorites: current.favorites.filter((e) =>
                allowed.has(e.spaceId),
              ),
              recent: current.recent.filter((e) => allowed.has(e.spaceId)),
            });
            await api('identity', '/account/preferences', {
              method: 'PATCH',
              csrf: account.csrfToken,
              body: { ...patch, version: current.version },
            });
            await client.invalidateQueries({
              predicate: (query) => query.queryKey.includes(user.id),
            });
            return true;
          } catch (error) {
            setMutationError(
              error instanceof Error
                ? error.message
                : '설정을 저장하지 못했어요.',
            );
            return false;
          } finally {
            prefLock.current = false;
          }
        },
        refresh: async () => {
          await client.invalidateQueries({
            predicate: (query) => query.queryKey.includes(user.id),
          });
        },
      }}
    >
      {(mutationError || snapshot.error || session.error) && (
        <p
          className="fixed top-2 left-1/2 z-50 max-w-lg rounded-xl bg-white p-4 shadow-lg"
          role="alert"
        >
          {mutationError || snapshot.error?.message || session.error?.message}
        </p>
      )}
      {children}
    </ProductContext.Provider>
  );
}
