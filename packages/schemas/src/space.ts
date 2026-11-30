import { z } from 'zod';
export const spaceInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9_-]{0,19}$/),
  description: z.string().trim().max(1000),
  icon: z.enum(['layers', 'code', 'palette', 'rocket']),
});
export const spaceSchema = spaceInputSchema.extend({
  space_id: z.string().min(1),
  workspace_id: z.string().min(1),
});
export type Space = z.infer<typeof spaceSchema>;
export const spacesSchema = z.array(spaceSchema);
export const favoriteIdsSchema = z.array(z.string().min(1));
