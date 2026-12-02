'use client';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sessionKey } from '@/lib/api/query-client';
import type { Account } from '@/lib/api/client';
import type { ServerDocument } from '@/lib/api/types';
export type UncertainComment = {
  body: string;
  parentId: string | null;
  previous: string[];
  checks: number;
};
export type WorkspaceDraft = {
  spaceId: string;
  doc: ServerDocument;
  dirty: boolean;
  commentBody: string;
  replyTo: string;
  uncertainComment: UncertainComment | null;
};
type DraftStore = Map<string, WorkspaceDraft>;
const Context = createContext<DraftStore | null>(null);
/** Tab memory only. Each principal can recover only their own unsaved draft. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [drafts] = useState<DraftStore>(() => new Map());
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      const account = client.getQueryData<Account>(sessionKey);
      // A different signed-in principal must not receive another user's warning.
      if (account?.user ? drafts.has(account.user.id) : drafts.size > 0)
        event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [drafts, client]);
  return <Context.Provider value={drafts}>{children}</Context.Provider>;
}
export function useWorkspaceDrafts() {
  const store = useContext(Context);
  if (!store) throw new Error('DraftProvider is required');
  return store;
}
