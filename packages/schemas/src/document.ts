import { z } from 'zod';
import { blockSchema, reportTypeSchema, requiredFieldSchema } from './template';

export const statusLabels = {
  writing: '작성중',
  written: '작성완료',
  pending_review: '검토대기',
  in_review: '검토중',
  confirmed: '확정',
} as const;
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
    space_id: z.string().min(1).default('default'),
    workspace_id: id,
    document_id: id,
    parent_id: id.nullable(),
    template_id: id.nullable(),
    required_fields: z.array(requiredFieldSchema),
    required_section_ids: z.array(id),
    created_by: id,
    authors: z.array(id).min(1),
    reader_ids: z.array(id),
    team_ids: z.array(id),
    lead_author_team_ids: z.array(id),
    title: z.string(),
    type: reportTypeSchema.nullable(),
    status: z.enum([
      'writing',
      'written',
      'pending_review',
      'in_review',
      'confirmed',
    ]),
    is_submitted: z.boolean(),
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
    (d) =>
      d.status !== 'confirmed' ||
      (d.approved_at !== null && d.approved_by !== null),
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
  | 'title'
  | 'period_start'
  | 'period_end'
  | 'required_fields'
  | 'required_section_ids'
> & {
  sections: Pick<Document['sections'][number], 'section_id' | 'content'>[];
};

function hasContent(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasContent);
  if (!value || typeof value !== 'object') return false;
  const node = value as Record<string, unknown>;
  if (node.type === 'tableContent' && Array.isArray(node.rows)) {
    const headers = typeof node.headerRows === 'number' ? node.headerRows : 0;
    return node.rows.slice(headers).some(hasContent);
  }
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
export function getSubmissionReadiness(doc: SubmissionInput) {
  const missingFields = doc.required_fields.filter(
    (field) => !doc[field]?.trim(),
  );
  const populated = new Set(
    doc.sections.filter((s) => hasContent(s.content)).map((s) => s.section_id),
  );
  const missingSections = doc.required_section_ids.filter(
    (id) => !populated.has(id),
  );
  const reasons =
    doc.period_start && doc.period_end && doc.period_start > doc.period_end
      ? ['period_reversed']
      : [];
  return {
    canSubmit:
      !missingFields.length && !missingSections.length && !reasons.length,
    missingFields,
    missingSections,
    reasons,
  };
}
