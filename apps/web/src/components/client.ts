export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function request<T>(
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
      },
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );
  const raw = await res.text();
  const data = raw ? JSON.parse(raw) : null;
  if (!res.ok)
    throw new ApiError(
      res.status,
      typeof data?.message === 'string'
        ? data.message
        : '요청을 완료할 수 없습니다.',
    );
  return schema.parse(data);
}
