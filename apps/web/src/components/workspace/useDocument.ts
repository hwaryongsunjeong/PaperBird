import { useStored } from './useStored';
import { seedDocuments } from './documentCatalog';
import { defaultBody } from './fixtures';
export type Doc = {
  title: string;
  body: string;
  status: string;
  reviewer: string;
  priority: string;
  cc: string[];
  reason: string;
  comments: string[];
};
export function useDocument(
  space: string,
  id: string,
  params: Record<string, string> = {},
) {
  const seed = seedDocuments(space).find((doc) => doc.id === id);
  const initial: Doc = {
    title:
      params.template ||
      seed?.title ||
      (id === 'demo' ? '11월 5주차 주간 보고' : '새 문서'),
    body: params.block ? params.block + '\n' : defaultBody,
    status: seed?.status || '작성한 문서',
    reviewer: '',
    priority: '보통',
    cc: [],
    reason: '',
    comments: [],
  };
  return useStored(
    space + '/docs/' + id,
    initial,
    space + '/docs/' + encodeURIComponent(id),
  );
}
