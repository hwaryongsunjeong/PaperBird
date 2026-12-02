'use client';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { ServerDocument } from '@/lib/api/types';
export type WorkspaceDraft = { spaceId: string; doc: ServerDocument };
type DraftStore = Map<string, WorkspaceDraft>;
const Context = createContext<DraftStore | null>(null);
/** Tab memory only. Each principal can recover only their own unsaved draft. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const [drafts] = useState<DraftStore>(() => new Map());
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (drafts.size) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [drafts]);
  return <Context.Provider value={drafts}>{children}</Context.Provider>;
}
export function useWorkspaceDrafts() {
  const store = useContext(Context);
  if (!store) throw new Error('DraftProvider is required');
  return store;
}
