import { ArrowLeft, Save, Send, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DynamicEditor } from '@/features/editor/components/DynamicEditor';
import { documentContent } from '@/features/editor/model/editorContent';
import { api } from '@/lib/api/client';
import { inputClass, statusNames } from '@/features/workspace/model/fields';
import type { ConnectedState } from '@/features/workspace/model/useConnectedWorkspace';
export function ConnectedDocument({ state }: { state: ConnectedState }) {
  const {
    account,
    members,
    doc,
    setDoc,
    busy,
    dirty,
    setDirty,
    conflict,
    setConflict,
    comments,
    setComments,
    replyTo,
    setReplyTo,
    history,
    editorActions,
    space,
    csrf,
    canEdit,
    run,
    canLeave,
    loadSpace,
    openDocument,
    save,
    transition,
    update,
  } = state;
  if (!space || !doc || !account?.user) return null;
  return (
    <section className="space-y-4 rounded-xl border bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            if (canLeave()) {
              setDoc(null);
              setDirty(false);
              setConflict(false);
            }
          }}
        >
          <ArrowLeft size={16} />
          목록
        </Button>
        <span className="text-sm">
          {statusNames[doc.status]} · {dirty ? '저장하지 않은 변경' : '저장됨'}
        </span>
        {canEdit && (
          <Button disabled={busy || conflict} onClick={save}>
            <Save size={16} />
            저장
          </Button>
        )}
      </div>
      {conflict && (
        <div role="alert" className="rounded-lg bg-amber-50 p-3 text-sm">
          현재 입력은 유지됩니다. 최신 문서를 불러오면 현재 입력을 버립니다.
          <Button variant="outline" onClick={() => openDocument(doc.id)}>
            최신 문서 불러오기
          </Button>
        </div>
      )}
      <label className="block text-sm">
        문서 제목
        <input
          className={inputClass}
          value={doc.title}
          maxLength={300}
          disabled={!canEdit || busy}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        리뷰어
        <select
          className={inputClass}
          value={doc.reviewerId ?? ''}
          disabled={!canEdit || busy}
          onChange={(e) => update({ reviewerId: e.target.value || null })}
        >
          <option value="">팀장을 선택해 주세요</option>
          {members
            .filter(
              (m) =>
                m.role === 'leader' &&
                m.status === 'active' &&
                m.id !== account.user!.id,
            )
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
        </select>
      </label>
      {canEdit && (
        <fieldset>
          <legend className="mb-2 text-sm">참조자</legend>
          <div className="flex flex-wrap gap-3">
            {members
              .filter(
                (m) =>
                  m.role !== 'admin' &&
                  m.status === 'active' &&
                  m.id !== account.user!.id,
              )
              .map((m) => (
                <label key={m.id} className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={doc.referenceIds.includes(m.id)}
                    onChange={(e) =>
                      update({
                        referenceIds: e.target.checked
                          ? [...doc.referenceIds, m.id]
                          : doc.referenceIds.filter((id) => id !== m.id),
                      })
                    }
                  />
                  {m.name}
                </label>
              ))}
          </div>
        </fieldset>
      )}
      <DynamicEditor
        actionsRef={editorActions}
        key={doc.id}
        {...documentContent(doc.content.blocks)}
        editable={canEdit && !busy}
        toolbar={canEdit}
        onChange={(change) => {
          update({
            content: {
              schemaVersion: 1,
              blocks: change.sections?.flatMap((s) => s.blocks) ?? [],
            },
            body: change.body,
          });
          return true;
        }}
      />
      <div className="flex flex-wrap gap-3">
        {canEdit && (
          <Button
            disabled={busy || dirty || conflict}
            onClick={() => transition('review-request')}
          >
            <Send size={16} />
            검토 요청
          </Button>
        )}
        {doc.status === 'draft' && canEdit && (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (!window.confirm('이 초안을 삭제할까요?')) return;
              void run(async () => {
                await api(
                  'document',
                  `/spaces/${space.id}/documents/${doc.id}`,
                  {
                    method: 'DELETE',
                    csrf,
                    body: { version: doc.version },
                  },
                );
                setDoc(null);
                setDirty(false);
                await loadSpace(space);
              });
            }}
          >
            초안 삭제
          </Button>
        )}
        {doc.status === 'review' && doc.reviewerId === account.user.id && (
          <>
            <Button disabled={busy} onClick={() => transition('approve')}>
              <Check size={16} />
              확정
            </Button>
            <form
              className="flex min-w-0 flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void transition(
                  'reject',
                  String(new FormData(e.currentTarget).get('reason')),
                );
              }}
            >
              <input
                name="reason"
                aria-label="반려 사유"
                required
                maxLength={4000}
                placeholder="반려 사유"
                className={inputClass}
              />
              <Button variant="outline" disabled={busy}>
                <X size={16} />
                반려
              </Button>
            </form>
          </>
        )}
      </div>
      <details>
        <summary className="cursor-pointer text-sm">검토 이력</summary>
        {history.map((h) => (
          <p className="my-2 text-sm" key={h.id}>
            {statusNames[h.fromStatus as keyof typeof statusNames]} →{' '}
            {statusNames[h.toStatus as keyof typeof statusNames]} {h.reason}
          </p>
        ))}
      </details>
      <section className="space-y-3 border-t pt-4">
        <h3 className="font-semibold">코멘트</h3>
        <div className="max-h-[420px] overflow-y-auto overscroll-contain space-y-3">
          {doc.currentReason &&
            !comments.some(
              (c) => c.body === '반려 사유: ' + doc.currentReason,
            ) && (
              <p className="rounded-lg bg-orange-50 p-4 text-sm text-orange-900">
                반려 사유: {doc.currentReason}
              </p>
            )}
          {comments
            .filter((c) => !c.parentId)
            .map((c) => {
              const replies = comments.filter((r) => r.parentId === c.id);
              return (
                <article key={c.id} className="rounded-xl border p-4 text-sm">
                  <strong>
                    {members.find((m) => m.id === c.authorId)?.name ?? '구성원'}
                  </strong>
                  <p className="my-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {c.body}
                  </p>
                  {replies.map((reply) => (
                    <div
                      key={reply.id}
                      className="ml-4 mt-3 rounded-lg border-l-2 border-primary bg-muted p-4"
                    >
                      <strong>
                        {members.find((m) => m.id === reply.authorId)?.name ??
                          '작성자'}{' '}
                        · 답글
                      </strong>
                      <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
                        {reply.body}
                      </p>
                    </div>
                  ))}
                  <div className="mt-3 flex justify-end">
                    {replies.length ? (
                      <small className="text-muted-foreground">
                        작성자 답글 완료
                      </small>
                    ) : doc.authorId === account.user!.id ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setReplyTo(c.id)}
                      >
                        답글
                      </Button>
                    ) : (
                      <small className="text-muted-foreground">
                        작성자만 답글을 남길 수 있어요
                      </small>
                    )}
                  </div>
                </article>
              );
            })}
        </div>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const body = new FormData(form).get('body');
            void run(async () => {
              await api(
                'document',
                `/spaces/${space.id}/documents/${doc.id}/comments`,
                {
                  method: 'POST',
                  csrf,
                  body: { body, parentId: replyTo || null },
                },
              );
              const result = await api<{ items: typeof comments }>(
                'document',
                `/spaces/${space.id}/documents/${doc.id}/comments`,
              );
              setComments(result.items);
              setReplyTo('');
              form.reset();
            });
          }}
        >
          {replyTo && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReplyTo('')}
            >
              답글 취소
            </Button>
          )}
          <textarea
            disabled={busy || (doc.authorId === account.user.id && !replyTo)}
            name="body"
            required
            maxLength={8000}
            aria-label="코멘트"
            className={inputClass}
          />
          <Button
            disabled={busy || (doc.authorId === account.user.id && !replyTo)}
          >
            {replyTo ? '답글 등록' : '코멘트 등록'}
          </Button>
          {doc.authorId === account.user.id && !replyTo && (
            <p className="text-xs text-muted-foreground">
              작성자는 기존 코멘트에 답글을 달 수 있어요.
            </p>
          )}
        </form>
      </section>
    </section>
  );
}
