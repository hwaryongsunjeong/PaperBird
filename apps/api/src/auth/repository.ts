import type {
  Account,
  CreateInvite,
  Session,
  Team,
  Workspace,
} from '@paperbird/schemas';
type StoredInvite = CreateInvite & { expires_at: number };
export type ScryptParameters = {
  N: number;
  r: number;
  p: number;
  maxmem: number;
};
export abstract class AccountRepository {
  abstract workspace: Workspace | undefined;
  abstract accounts: Map<string, Account>;
  abstract passwords: Map<
    string,
    { salt: string; hash: Buffer; params: ScryptParameters }
  >;
  abstract teams: Map<string, Team>;
  abstract sessions: Map<string, Session>;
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
