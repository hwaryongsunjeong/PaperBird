'use client';
import { useQuery } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { accountSchema, type Account } from '@paperbird/schemas';
import { request, ApiError } from './client';
export function loginLocation(path: string) {
  return '/login?next=' + encodeURIComponent(path);
}
export function useSession() {
  return useQuery({
    queryKey: ['session'],
    queryFn: () => request('/auth/me', accountSchema),
    retry: false,
  });
}
export function Protected({
  children,
}: {
  children: (u: Account) => ReactNode;
}) {
  const session = useSession();
  const unauthorized =
    session.error instanceof ApiError && session.error.status === 401;
  useEffect(() => {
    if (unauthorized)
      location.replace(
        loginLocation(location.pathname + location.search + location.hash),
      );
  }, [unauthorized]);
  if (session.error && !unauthorized)
    return <p role="alert">{session.error.message}</p>;
  if (unauthorized || !session.data) return <p>계정 확인 중…</p>;
  return children(session.data);
}
