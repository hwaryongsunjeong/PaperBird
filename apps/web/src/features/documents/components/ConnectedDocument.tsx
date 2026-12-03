import { useRef, useState } from 'react';
import { Tabs } from '@/features/workspace/components/UI';
import { TemplateThumbnail } from '@/features/catalog/components/TemplateThumbnail';
import '@/styles/server-document.css';
import { ArrowLeft, Save, Send, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DynamicEditor } from '@/features/editor/components/DynamicEditor';
import { documentContent } from '@/features/editor/model/editorContent';
import { submitComment } from '@/features/documents/model/submitComment';
import { api, ApiError } from '@/lib/api/client';
import { inputClass, statusNames } from '@/features/workspace/model/fields';
import type { ConnectedState } from '@/features/workspace/model/useConnectedWorkspace';
export function ConnectedDocument({
  state,
  onBack,
  design = false,
}: {
  state: ConnectedState;
  onBack?: () => void;
  design?: boolean;
}) {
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
    setError,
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
    commentBody,
    setCommentBody,
    uncertainComment: uncertain,
    setUncertainComment: setUncertain,
    discardComment,
  } = state;
  const [sidebar, setSidebar] = useState('문서 정보');
  const commentInput = useRef<HTMLTextAreaElement>(null);
  if (!space || !doc || !account?.user) return null;
  return (
    <section
      className={
        design
          ? 'serverDocumentEditor space-y-4 bg-white p-5'
          : 'space-y-4 rounded-xl border bg-white p-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            if (canLeave()) {
              discardComment();
              setDoc(null);
              setDirty(false);
              setConflict(false);
              onBack?.();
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
      <div className={design ? 'serverEditorSplit' : 'contents'}>
        <div className={design ? 'serverDocumentStage' : 'contents'}>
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
                    discardComment();
                    setDoc(null);
                    setDirty(false);
                    await loadSpace(space);
                    onBack?.();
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
                    <article
                      key={c.id}
                      className="rounded-xl border p-4 text-sm"
                    >
                      <strong>
                        {members.find((m) => m.id === c.authorId)?.name ??
                          '구성원'}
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
                            {members.find((m) => m.id === reply.authorId)
                              ?.name ?? '작성자'}{' '}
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
                            disabled={busy || !!uncertain}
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
                if (uncertain) return;
                const body = commentBody.trim();
                const parentId = replyTo || null;
                const previous = comments.map((c) => c.id);
                void run(async () => {
                  try {
                    const result = await submitComment(
                      `/spaces/${space.id}/documents/${doc.id}/comments`,
                      csrf!,
                      body,
                      parentId,
                      (comment) => {
                        discardComment();
                        setComments((current) => [...current, comment]);
                      },
                    );
                    if (result.items) setComments(result.items);
                    else
                      setError(
                        '댓글은 저장됐지만 목록을 갱신하지 못했어요. 다시 등록하지 말고 목록을 새로 확인해 주세요.',
                      );
                  } catch (error) {
                    if (
                      error instanceof ApiError &&
                      (error.status === 0 ||
                        error.status >= 500 ||
                        error.code === 'INVALID_RESPONSE')
                    )
                      setUncertain({ body, parentId, previous, checks: 0 });
                    throw error;
                  }
                });
              }}
            >
              {uncertain && (
                <div
                  role="alert"
                  className="rounded-lg bg-amber-50 p-3 text-sm"
                >
                  등록 결과를 확인하지 못했어요. 중복 등록을 막기 위해 전송을
                  잠시 막았습니다. 입력은 이 탭에 임시 보관됩니다. 새로고침이나
                  탭을 닫기 전 내용을 복사해 주세요.
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const result = await api<{ items: typeof comments }>(
                          'document',
                          `/spaces/${space.id}/documents/${doc.id}/comments`,
                        );
                        setComments(result.items);
                        if (
                          result.items.some(
                            (c) =>
                              !uncertain.previous.includes(c.id) &&
                              c.authorId === account.user!.id &&
                              c.body === uncertain.body &&
                              c.parentId === uncertain.parentId,
                          )
                        ) {
                          discardComment();
                        } else {
                          setUncertain({
                            ...uncertain,
                            checks: uncertain.checks + 1,
                          });
                          setError(
                            '목록에서 일치하는 댓글을 찾지 못했어요. 다시 확인하거나 중복 가능성을 확인한 뒤 재시도할 수 있어요.',
                          );
                        }
                      })
                    }
                  >
                    등록 여부 확인
                  </Button>
                  {uncertain.checks > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        if (
                          !window.confirm(
                            '이전 요청이 늦게 처리되면 중복 댓글이 생길 수 있어요. 미등록으로 보고 다시 작성할까요?',
                          )
                        )
                          return;
                        setUncertain(null);
                        setError(
                          '내용을 확인한 뒤 등록 버튼을 눌러 주세요. 이전 요청이 처리됐다면 중복될 수 있어요.',
                        );
                      }}
                    >
                      미등록으로 보고 다시 시도
                    </Button>
                  )}
                </div>
              )}
              {replyTo && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy || !!uncertain}
                  onClick={() => setReplyTo('')}
                >
                  답글 취소
                </Button>
              )}
              <textarea
                ref={commentInput}
                readOnly={
                  !!uncertain || (doc.authorId === account.user.id && !replyTo)
                }
                disabled={busy}
                name="body"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                required
                maxLength={8000}
                aria-label="코멘트"
                className={inputClass}
              />
              <Button
                disabled={
                  busy ||
                  !!uncertain ||
                  (doc.authorId === account.user.id && !replyTo)
                }
              >
                {replyTo ? '답글 등록' : '코멘트 등록'}
              </Button>
              {commentBody && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={async () => {
                      try {
                        if (!navigator.clipboard?.writeText)
                          throw new Error('Clipboard unavailable');
                        await navigator.clipboard.writeText(commentBody);
                        state.setNotice('코멘트 내용을 복사했어요.');
                      } catch {
                        commentInput.current?.focus();
                        commentInput.current?.select();
                        state.setNotice(
                          '자동으로 복사하지 못했어요. 선택된 내용을 Ctrl+C 또는 ⌘C로 복사해 주세요.',
                        );
                      }
                    }}
                  >
                    내용 복사
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          '보관한 코멘트 입력을 버릴까요? 이미 서버에 등록된 댓글은 삭제되지 않아요.',
                        )
                      )
                        discardComment();
                    }}
                  >
                    입력 버리기
                  </Button>
                </div>
              )}
              {doc.authorId === account.user.id && !replyTo && (
                <p className="text-xs text-muted-foreground">
                  작성자는 기존 코멘트에 답글을 달 수 있어요.
                </p>
              )}
            </form>
          </section>
        </div>
        <aside className={design ? 'serverDocumentSidebar' : 'contents'}>
          <Tabs
            items={['문서 정보', '템플릿', '블록']}
            value={sidebar}
            onChange={setSidebar}
          >
            {sidebar === '문서 정보' ? (
              <div className="grid gap-5">
                {' '}
                <label className="block text-sm">
                  리뷰어
                  <select
                    className={inputClass}
                    value={doc.reviewerId ?? ''}
                    disabled={!canEdit || busy}
                    onChange={(e) =>
                      update({ reviewerId: e.target.value || null })
                    }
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
                                    : doc.referenceIds.filter(
                                        (id) => id !== m.id,
                                      ),
                                })
                              }
                            />
                            {m.name}
                          </label>
                        ))}
                    </div>
                  </fieldset>
                )}
              </div>
            ) : (
              <div className="grid gap-4">
                {(sidebar === '템플릿' ? state.templates : state.blocks).map(
                  (item) => (
                    <article
                      key={item.id}
                      className="overflow-hidden rounded-xl border bg-white"
                    >
                      <div
                        className="h-32 overflow-hidden bg-muted p-3"
                        aria-hidden
                      >
                        <TemplateThumbnail
                          tone="#7a1f2e"
                          name={item.name}
                          content={documentContent(item.content.blocks)}
                        />
                      </div>
                      <div className="p-3">
                        <h3 className="font-semibold text-sm">{item.name}</h3>
                        <p className="my-2 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!canEdit || busy}
                          onClick={() => {
                            if (sidebar === '템플릿') {
                              if (
                                window.confirm(
                                  '현재 본문을 이 템플릿으로 바꿀까요? 저장 버튼을 누르기 전에는 서버 원문이 바뀌지 않아요.',
                                )
                              )
                                update({
                                  content: structuredClone(item.content),
                                  body: documentContent(item.content.blocks)
                                    .body,
                                });
                            } else
                              editorActions.current?.insert(
                                structuredClone(item.content.blocks),
                              );
                          }}
                        >
                          {sidebar === '템플릿'
                            ? '본문에 적용'
                            : '커서 위치에 삽입'}
                        </Button>
                      </div>
                    </article>
                  ),
                )}
              </div>
            )}
          </Tabs>
        </aside>
      </div>
    </section>
  );
}
