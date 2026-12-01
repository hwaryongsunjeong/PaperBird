import { findTemplate } from './templateCatalog';
import {
  blockContent,
  documentContent,
  templateDocument,
} from './editorContent';
import type { PartialBlock } from '@blocknote/core';
import { useStored } from './useStored';
import { seedDocuments } from './documentCatalog';
import {
  deliveredDocs,
  defaultBody,
  documentBodies,
  improvementComments,
} from './fixtures';
export type DocComment = {
  id: string;
  author: string;
  role: string;
  text: string;
};
export type Doc = {
  title: string;
  body: string;
  sections?: { heading: string; blocks: PartialBlock[] }[];
  status: string;
  reviewer: string;
  priority: string;
  cc: string[];
  reason: string;
  history?: string[];
  comments: (string | DocComment)[];
};
export function destinations(status: string) {
  if (status === '검토대기') return ['확정', '반려'];
  if (status === '작성한 문서' || status === '반려') return ['검토대기'];
  return [];
}

export function transition(
  doc: Doc,
  target: string,
  reviewer = doc.reviewer,
  reason = '',
): Doc | null {
  if (
    !destinations(doc.status).includes(target) ||
    (target === '검토대기' && !reviewer) ||
    (target === '반려' && !reason.trim())
  )
    return null;
  const history = doc.reason
    ? [...(doc.history ?? []), doc.reason]
    : doc.history;
  return {
    ...doc,
    status: target,
    reviewer,
    history,
    reason: target === '반려' ? reason.trim() : '',
  };
}

export function createDocument(
  space: string,
  id: string,
  params: Record<string, string> = {},
) {
  const seed = seedDocuments(space).find((doc) => doc.id === id);
  const delivered = deliveredDocs.find((d) => d.title === id);
  const improvement = space === 'demo' && id === '로딩 시간 최적화 개선 보고';
  const initial: Doc = {
    title:
      findTemplate(params.template ?? '')?.name ||
      params.template ||
      seed?.title ||
      delivered?.title ||
      (params.block ? '' : id === 'demo' ? '11월 5주차 주간 보고' : '새 문서'),
    ...(params.block
      ? documentContent(blockContent(params.block))
      : params.template
        ? templateDocument(params.template)
        : { body: delivered?.body || documentBodies[id] || defaultBody }),
    status: seed?.status || (delivered ? '확정' : '작성한 문서'),
    reviewer: '',
    priority: '보통',
    cc: [],
    reason:
      seed?.status === '반려'
        ? '점검 결과에 대한 근거와 수치를 보완해 주세요.'
        : '',
    comments: improvement ? improvementComments : [],
  };
  return initial;
}

export function useDocument(
  space: string,
  id: string,
  params: Record<string, string> = {},
) {
  return useStored(
    space + '/docs/' + id,
    createDocument(space, id, params),
    space + '/docs/' + encodeURIComponent(id),
  );
}
