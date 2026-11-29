import { z } from 'zod';
import { documentSchema, documentSectionSchema } from './document';
import { templateSchema, reportTypeSchema } from './template';
const id = z.string().trim().min(1);
export const userSchema = z.object({
  id,
  role: z.enum(['member', 'lead', 'executive', 'admin']),
  workspace_id: id,
});
export type User = z.infer<typeof userSchema>;
export const createDocumentSchema = z.strictObject({
  space_id: id.optional(),
  template_id: id.nullable().optional(),
  parent_id: id.nullable().optional(),
});
export const editDocumentSchema = z
  .strictObject({
    title: z.string(),
    period_start: z.iso.date().nullable(),
    period_end: z.iso.date().nullable(),
    sections: z.array(documentSectionSchema).min(1),
    authors: z.array(id).min(1),
    reader_ids: z.array(id),
  })
  .partial();
export const moveSchema = z.strictObject({ parent_id: id.nullable() });
export const templateQuerySchema = z.strictObject({
  category: id.optional(),
  search: z.string().optional(),
});
export const saveTemplateSchema = z
  .strictObject({
    document_id: id,
    name: id,
    description: z.string(),
    category: id,
    report_type: reportTypeSchema.nullable(),
  })
  .refine((v) => (v.category === '보고') === (v.report_type !== null));
export const metadataSchema = z.object({
  title: z.string(),
  authors: z.array(id),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
});
export const treeItemSchema = metadataSchema.extend({
  is_submitted: z.boolean().optional(),
  document_id: id,
  parent_id: id.nullable(),
});
export type TreeItem = z.infer<typeof treeItemSchema>;
export const listingSchema = z.union([
  z.array(treeItemSchema),
  z.array(metadataSchema.strict()),
]);
export const readSchema = z.union([documentSchema, metadataSchema.strict()]);
export const templatesSchema = z.array(templateSchema);
export const submissionMessage =
  '필수 항목을 채우면 제출할 수 있어요. 지금은 임시저장만 가능합니다.';
