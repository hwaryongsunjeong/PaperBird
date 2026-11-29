import { z } from 'zod';
import { userSchema } from './contracts';
export const roleSchema = userSchema.shape.role;
export const roleLabels = {
  admin: '관리자',
  member: '팀원',
  lead: '팀장',
  executive: '임원',
} as const;
export const accountStatusLabels = {
  active: '활성',
  inactive: '비활성',
} as const;
const name = z.string().trim().min(1).max(100);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const password = z.string().min(8).max(128);
export const accountSchema = userSchema.extend({
  name,
  email,
  team_id: z.string().nullable(),
  status: z.enum(['active', 'inactive']),
});
export type Account = z.infer<typeof accountSchema>;
export const workspaceSchema = z.object({ id: z.string(), name });
export const createTeamSchema = z.strictObject({ name });
export const teamSchema = workspaceSchema.extend({ workspace_id: z.string() });
export const loginSchema = z.strictObject({ email, password });
export const signupSchema = loginSchema.extend({ name, workspace_name: name });
export const acceptInviteSchema = loginSchema.extend({
  name,
  token: z.string().regex(/^[a-f0-9]{64}$/),
});
export const createInviteSchema = z.strictObject({
  email,
  team_id: z.string().min(1),
  role: z.enum(['member', 'lead', 'executive']),
});
export const inviteSchema = createInviteSchema.extend({
  id: z.string(),
  expires_at: z.iso.datetime(),
  invite_url: z.url().optional(),
});
export const sessionSchema = z.object({
  user_id: z.string(),
  expires_at: z.number(),
});
export const logoutSchema = z.object({ success: z.boolean() });
export type Workspace = z.infer<typeof workspaceSchema>;
export type Team = z.infer<typeof teamSchema>;
export type Invite = z.infer<typeof inviteSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type CreateInvite = z.infer<typeof createInviteSchema>;
export type AcceptInvite = z.infer<typeof acceptInviteSchema>;
export type Login = z.infer<typeof loginSchema>;
export type Signup = z.infer<typeof signupSchema>;
