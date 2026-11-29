import { z } from 'zod';
import { blockSchema, reportTypeSchema, type Template } from './template';

const id = z.string().min(1);
export const documentSectionSchema = z.object({
  section_id: id,
  heading: z.string(),
  summary: z.string(),
  key_facts: z.array(z.string()),
  content: z.array(blockSchema),
});
export const documentSchema = z
  .object({
    workspace_id: id,
    document_id: id,
    parentId: id.nullable(),
    template_id: id,
    created_by: id,
    authors: z.array(id).min(1),
    reader_ids: z.array(id),
    team_ids: z.array(id),
    lead_author_team_ids: z.array(id),
    title: z.string(),
    type: reportTypeSchema,
    status: z.enum(['작성중', '작성완료', '검토대기', '검토중', '확정']),
    is_submitted: z.boolean(),
    saveMode: z.enum(['draft', 'saved']),
    period_start: z.iso.date().nullable(),
    period_end: z.iso.date().nullable(),
    created_at: z.iso.datetime(),
    updated_at: z.iso.datetime(),
    approved_at: z.iso.datetime().nullable(),
    approved_by: id.nullable(),
    summary: z.string(),
    keywords: z.array(z.string()),
    sections: z.array(documentSectionSchema),
  })
  .refine(
    (d) => d.is_submitted === (d.saveMode === 'saved'),
    '저장 구분과 제출 여부가 일치해야 합니다',
  )
  .refine(
    (d) =>
      d.status !== '확정' || (d.approved_at !== null && d.approved_by !== null),
    '확정 문서에는 승인자와 시각이 필요합니다',
  )
  .refine(
    (d) =>
      new Set(d.sections.map((s) => s.section_id)).size === d.sections.length,
    '섹션 ID는 고유해야 합니다',
  );
export type Document = z.infer<typeof documentSchema>;
type SubmissionInput = Pick<
  Document,
  'title' | 'period_start' | 'period_end'
> & {
  sections: Pick<Document['sections'][number], 'section_id' | 'content'>[];
};

function hasContent(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasContent);
  if (!value || typeof value !== 'object') return false;
  const node = value as Record<string, unknown>;
  if (
    node.type === 'image' &&
    node.props &&
    typeof node.props === 'object' &&
    'url' in node.props &&
    hasContent(node.props.url)
  )
    return true;
  return ['text', 'content', 'children', 'rows', 'cells'].some((key) =>
    hasContent(node[key]),
  );
}
export function getSubmissionReadiness(
  doc: SubmissionInput,
  template: Template,
) {
  const missingFields = template.requiredFields.filter(
    (field) => !doc[field]?.trim(),
  );
  const populated = new Set(
    doc.sections.filter((s) => hasContent(s.content)).map((s) => s.section_id),
  );
  const missingSections = template.sections
    .filter((s) => s.required && !populated.has(s.id))
    .map((s) => s.id);
  return {
    canSubmit: missingFields.length === 0 && missingSections.length === 0,
    missingFields,
    missingSections,
  };
}
