import { useCallback, useEffect, useRef, useState } from 'react';
import type { EditorActions } from '../workspace/RichEditor';
import {
  api,
  ApiError,
  type Account,
  type Space,
  type ServerDocument,
  type CatalogItem,
  type Member,
} from '../../lib/server-api/client';
export function useConnectedWorkspace() {
  const [account, setAccount] = useState<Account | null>(null),
    [spaceId, setSpaceId] = useState(''),
    [docs, setDocs] = useState<ServerDocument[]>([]),
    [templates, setTemplates] = useState<CatalogItem[]>([]),
    [blocks, setBlocks] = useState<CatalogItem[]>([]),
    [members, setMembers] = useState<Member[]>([]),
    [doc, setDoc] = useState<ServerDocument | null>(null);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(''),
    [dirty, setDirty] = useState(false),
    [conflict, setConflict] = useState(false),
    [signup, setSignup] = useState(false),
    [inviteToken, setInviteToken] = useState(''),
    [inviteUrl, setInviteUrl] = useState(''),
    [catalogTab, setCatalogTab] = useState<'templates' | 'blocks'>('templates'),
    [preview, setPreview] = useState<CatalogItem | null>(null),
    [nextCursor, setNextCursor] = useState<string | null>(null),
    [comments, setComments] = useState<
      { id: string; authorId: string; parentId: string | null; body: string }[]
    >([]),
    [replyTo, setReplyTo] = useState(''),
    [history, setHistory] = useState<
      {
        id: string;
        fromStatus: string;
        toStatus: string;
        reason: string | null;
      }[]
    >([]);
  const editorActions = useRef<EditorActions | null>(null);
  const lock = useRef(false),
    dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const space = account?.spaces?.find((s) => s.id === spaceId);
  const company =
    account?.companies?.find((c) => c.id === space?.companyId) ??
    account?.companies?.[0];
  const csrf = account?.csrfToken;
  const canEdit =
    !!doc &&
    doc.authorId === account?.user?.id &&
    ['draft', 'rejected'].includes(doc.status);
  const refreshAccount = useCallback(async () => {
    const data = await api<Account>('identity', '/auth/me');
    setAccount(data);
    return data;
  }, []);
  const run = useCallback(async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : '요청을 처리하지 못했습니다.');
      if (e instanceof ApiError && e.code === 'VERSION_CONFLICT')
        setConflict(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    setInviteToken(
      new URLSearchParams(window.location.hash.slice(1)).get('invite') ?? '',
    );
    void run(async () => {
      await refreshAccount();
    });
  }, [refreshAccount, run]);
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);
  const canLeave = () =>
    !dirtyRef.current ||
    window.confirm('저장하지 않은 변경을 버리고 이동할까요?');
  async function loadSpace(selected: Space, cursor?: string) {
    const base = '/spaces/' + selected.id;
    const [catalog, reusable, people, documents] = await Promise.all([
      api<{ items: CatalogItem[] }>('document', base + '/templates?limit=100'),
      api<{ items: CatalogItem[] }>('document', base + '/blocks?limit=100'),
      api<{ items: Member[] }>(
        'identity',
        `/companies/${selected.companyId}/members?limit=100&spaceId=${selected.id}`,
      ),
      selected.role === 'admin'
        ? Promise.resolve({ items: [] as ServerDocument[], nextCursor: null })
        : api<{ items: ServerDocument[]; nextCursor: string | null }>(
            'document',
            base +
              '/documents?limit=30' +
              (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''),
          ),
    ]);
    setTemplates(catalog.items);
    setBlocks(reusable.items);
    setMembers(people.items);
    setDocs(documents.items);
    setNextCursor(documents.nextCursor);
  }
  async function selectSpace(selected: Space) {
    if (!canLeave()) return;
    await run(async () => {
      await loadSpace(selected);
      setSpaceId(selected.id);
      setDoc(null);
      setReplyTo('');
      setPreview(null);
      setDirty(false);
      setConflict(false);
    });
  }
  async function openDocument(id: string) {
    if (!space || !canLeave()) return;
    await run(async () => {
      const base = `/spaces/${space.id}/documents/${id}`;
      const [value, replies, events] = await Promise.all([
        api<ServerDocument>('document', base),
        api<{ items: typeof comments }>('document', base + '/comments'),
        api<{ items: typeof history }>('document', base + '/history'),
      ]);
      setReplyTo('');
      setDoc(value);
      setComments(replies.items);
      setHistory(events.items);
      setDirty(false);
      setConflict(false);
      setPreview(null);
    });
  }
  async function createDocument(templateId?: string) {
    if (!space || !canLeave()) return;
    await run(async () => {
      const value = await api<ServerDocument>(
        'document',
        `/spaces/${space.id}/documents`,
        {
          method: 'POST',
          csrf,
          body: { title: '', ...(templateId ? { templateId } : {}) },
        },
      );
      setDoc(value);
      setDirty(false);
      setReplyTo('');
      setConflict(false);
      setComments([]);
      setHistory([]);
      setPreview(null);
      await loadSpace(space);
    });
  }
  async function save() {
    if (!space || !doc) return;
    await run(async () => {
      const saved = await api<ServerDocument>(
        'document',
        `/spaces/${space.id}/documents/${doc.id}`,
        {
          method: 'PATCH',
          csrf,
          body: {
            version: doc.version,
            title: doc.title,
            content: doc.content,
            reviewerId: doc.reviewerId,
            referenceIds: doc.referenceIds,
          },
        },
      );
      setDoc(saved);
      setDirty(false);
      setConflict(false);
      setNotice('저장했어요.');
      await loadSpace(space);
    });
  }
  async function transition(
    action: 'review-request' | 'approve' | 'reject',
    reason?: string,
  ) {
    if (!space || !doc) return;
    if (dirty) {
      setError('먼저 변경 내용을 저장해 주세요.');
      return;
    }
    await run(async () => {
      const updated = await api<ServerDocument>(
        'document',
        `/spaces/${space.id}/documents/${doc.id}/${action}`,
        {
          method: 'POST',
          csrf,
          body: { version: doc.version, ...(reason ? { reason } : {}) },
        },
      );
      setDoc(updated);
      await loadSpace(space);
      const events = await api<{ items: typeof history }>(
        'document',
        `/spaces/${space.id}/documents/${doc.id}/history`,
      );
      setHistory(events.items);
      const replies = await api<{ items: typeof comments }>(
        'document',
        `/spaces/${space.id}/documents/${doc.id}/comments`,
      );
      setComments(replies.items);
      setReplyTo('');
      setNotice('문서 상태를 변경했어요.');
    });
  }
  function update(change: Partial<ServerDocument>) {
    setDoc((current) => (current ? { ...current, ...change } : null));
    setDirty(true);
  }

  return {
    account,
    setAccount,
    spaceId,
    setSpaceId,
    docs,
    templates,
    blocks,
    members,
    doc,
    setDoc,
    error,
    setError,
    busy,
    notice,
    setNotice,
    dirty,
    setDirty,
    conflict,
    setConflict,
    signup,
    setSignup,
    inviteToken,
    inviteUrl,
    setInviteUrl,
    catalogTab,
    setCatalogTab,
    preview,
    setPreview,
    nextCursor,
    comments,
    setComments,
    replyTo,
    setReplyTo,
    history,
    editorActions,
    space,
    company,
    csrf,
    canEdit,
    refreshAccount,
    run,
    canLeave,
    loadSpace,
    selectSpace,
    openDocument,
    createDocument,
    save,
    transition,
    update,
  };
}
export type ConnectedState = ReturnType<typeof useConnectedWorkspace>;
