import type { EditorBlock } from '../../components/workspace/editorSchema';
export type Content = { schemaVersion: 1; blocks: EditorBlock[] };
export type Space = {
  id: string;
  companyId: string;
  name: string;
  color: string;
  role: string;
  gameId: string | null;
};
export type Account = {
  user: { id: string; name: string; email: string } | null;
  csrfToken: string;
  companies?: { id: string; name: string; role: string }[];
  spaces?: Space[];
};
export type ServerDocument = {
  id: string;
  title: string;
  content: Content;
  body: string;
  version: number;
  status: 'draft' | 'review' | 'approved' | 'rejected';
  authorId: string;
  reviewerId: string | null;
  referenceIds: string[];
  currentReason: string | null;
};
export type CatalogItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  content: Content;
  version: number;
  authorId: string | null;
  readOnly: boolean;
};
export type Member = { id: string; name: string; role: string; status: string };
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
const origins = {
  identity: process.env.NEXT_PUBLIC_IDENTITY_API_URL ?? 'http://localhost:4010',
  document: process.env.NEXT_PUBLIC_DOCUMENT_API_URL ?? 'http://localhost:4020',
};
export async function api<T>(
  service: keyof typeof origins,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    csrf?: string;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(origins[service] + '/v1' + path, {
      method: options.method ?? 'GET',
      credentials: 'include',
      cache: 'no-store',
      signal: options.signal,
      headers: {
        ...(options.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' }),
        ...(options.csrf ? { 'X-CSRF-Token': options.csrf } : {}),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw error;
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      '서비스에 연결할 수 없습니다. 입력 내용은 유지됩니다.',
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      response.status,
      data?.code ?? 'REQUEST_FAILED',
      data?.message ?? '요청을 처리하지 못했습니다.',
    );
  return data as T;
}
