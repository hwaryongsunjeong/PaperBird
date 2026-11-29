import type { User } from '@paperbird/schemas';
export async function request<T>(
  user: User,
  path: string,
  schema: { parse: (v: unknown) => T },
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const res = await fetch(
    (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000') + path,
    {
      method,
      headers: {
        'content-type': 'application/json',
        'x-user-id': user.id,
        'x-user-role': user.role,
        'x-workspace-id': user.workspace_id,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );
  const raw = await res.text();
  const data = raw ? JSON.parse(raw) : null;
  if (!res.ok)
    throw new Error(
      typeof data?.message === 'string'
        ? data.message
        : '요청을 완료할 수 없습니다.',
    );
  return schema.parse(data);
}
