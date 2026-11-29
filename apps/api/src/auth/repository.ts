import type {
  Account,
  createInviteSchema,
  sessionSchema,
  teamSchema,
  workspaceSchema,
} from '@paperbird/schemas';
type StoredInvite = typeof createInviteSchema._output & { expires_at: number };
export abstract class AccountRepository {
  abstract workspace: typeof workspaceSchema._output | undefined;
  abstract accounts: Map<string, Account>;
  abstract passwords: Map<string, { salt: string; hash: Buffer }>;
  abstract teams: Map<string, typeof teamSchema._output>;
  abstract sessions: Map<string, typeof sessionSchema._output>;
  abstract invites: Map<string, StoredInvite>;
}
export class MemoryAccounts extends AccountRepository {
  workspace: AccountRepository['workspace'];
  accounts: AccountRepository['accounts'] = new Map();
  passwords: AccountRepository['passwords'] = new Map();
  teams: AccountRepository['teams'] = new Map();
  sessions: AccountRepository['sessions'] = new Map();
  invites: AccountRepository['invites'] = new Map();
}
