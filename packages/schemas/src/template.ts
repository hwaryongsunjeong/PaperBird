import { z } from 'zod';

export const reportTypeSchema = z.enum([
  'dailyProgress',
  'weeklyProgress',
  'performanceImprovement',
  'playerFeedback',
]);
export const requiredFieldSchema = z.enum([
  'title',
  'period_start',
  'period_end',
]);
export const blockSchema = z
  .object({
    type: z.string().min(1),
    id: z.string().min(1).optional(),
    props: z.record(z.string(), z.json()).optional(),
    content: z.json().optional(),
    get children(): z.ZodOptional<z.ZodArray<typeof blockSchema>> {
      return z.array(blockSchema).optional();
    },
  })
  .catchall(z.json());

export const templateSectionSchema = z.object({
  id: z.string().min(1),
  heading: z.string().trim().min(1),
  description: z.string(),
  initialBlocks: z.array(blockSchema),
  required: z.boolean(),
});
export const templateSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().min(1),
    description: z.string(),
    reportType: reportTypeSchema,
    sections: z.array(templateSectionSchema).min(1),
    requiredFields: z.array(requiredFieldSchema),
    created_at: z.iso.datetime(),
  })
  .and(
    z.discriminatedUnion('scope', [
      z.object({
        scope: z.literal('default'),
        workspace_id: z.null(),
        created_by: z.null(),
      }),
      z.object({
        scope: z.literal('workspace'),
        workspace_id: z.string().min(1),
        created_by: z.string().min(1),
      }),
    ]),
  )
  .refine(
    (t) => new Set(t.sections.map((s) => s.id)).size === t.sections.length,
    '섹션 ID는 고유해야 합니다',
  );
export type Template = z.infer<typeof templateSchema>;
