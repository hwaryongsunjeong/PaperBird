'use client';
import { useRef, useState } from 'react';
import { Button } from '../ui/button';
import { UserAvatar } from '../UserAvatar';
import { improvementComments } from './fixtures';
import type { Doc, DocComment } from './useDocument';

type ThreadComment = DocComment & { createdAt?: string; replyTo?: string };
export function DocumentComments({
  doc,
  space,
  id,
  reviewer,
  save,
}: {
  doc: Doc;
  space: string;
  id: string;
  reviewer: string;
  save: (comments: Doc['comments']) => boolean;
}) {
  const [text, setText] = useState(''),
    [replyTo, setReplyTo] = useState(''),
    [error, setError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null),
    list = useRef<HTMLDivElement>(null);
  const sourceSample = space === 'demo' && id === '로딩 시간 최적화 개선 보고';
  const comments: ThreadComment[] = doc.comments.map((entry, index) =>
    typeof entry === 'string'
      ? (sourceSample
          ? improvementComments.find((c) => c.text === entry)
          : undefined) || {
          id: 'legacy-' + index,
          author: '작성자 미기록',
          role: '',
          text: entry,
        }
      : entry,
  );
  const selected = comments.find((c) => c.id === replyTo);
  return (
    <aside className="docComments" aria-label="문서 정보와 코멘트">
      <header>
        <h2>코멘트 {comments.length}</h2>
        <span>리뷰어 · 참조자 · 작성자 답글</span>
      </header>
      <div className="docCommentList" ref={list}>
        {comments.length ? (
          comments.map((comment) => {
            const original =
              sourceSample &&
              improvementComments.some(
                (c) => c.id === comment.id && c.text === comment.text,
              );
            const reply =
              comment.replyTo ||
              (original && comment.id === 'sample-author'
                ? 'sample-reviewer'
                : '');
            const time = comment.createdAt
              ? new Intl.DateTimeFormat('ko-KR', {
                  hour: 'numeric',
                  minute: '2-digit',
                }).format(new Date(comment.createdAt))
              : original
                ? (
                    {
                      'sample-reviewer': '오전 10:12',
                      'sample-author': '오전 10:30',
                      'sample-cc': '어제',
                    } as Record<string, string>
                  )[comment.id]
                : '';
            return (
              <article
                key={comment.id}
                className="docThreadEntry"
                data-reply={Boolean(reply)}
                id={'comment-' + comment.id}
              >
                <UserAvatar name={comment.author} />
                <div>
                  <div className="docCommentMeta">
                    <b>{comment.author}</b>
                    {comment.role && (
                      <span data-role={comment.role}>{comment.role}</span>
                    )}
                    {time && <time dateTime={comment.createdAt}>{time}</time>}
                  </div>
                  <p>
                    {original && comment.id !== 'sample-author' && (
                      <sup>{comment.id === 'sample-reviewer' ? '1' : '2'}</sup>
                    )}
                    {comment.text}
                  </p>
                  <button
                    type="button"
                    className="docReplyAction"
                    onClick={() => {
                      setReplyTo(comment.id);
                      input.current?.focus();
                    }}
                  >
                    답글
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <p className="docNoComments">아직 코멘트가 없어요.</p>
        )}
      </div>
      <form
        className="docCommentComposer"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          const next: ThreadComment = {
            id: crypto.randomUUID(),
            author: reviewer,
            role: '리뷰어',
            text: text.trim(),
            createdAt: new Date().toISOString(),
            ...(replyTo ? { replyTo } : {}),
          };
          if (!save([...doc.comments, next])) {
            setError(
              '코멘트를 저장하지 못했어요. 입력한 내용을 유지했으니 다시 시도해 주세요.',
            );
            return;
          }
          setText('');
          setReplyTo('');
          setError('');
          requestAnimationFrame(() =>
            list.current?.scrollTo({
              top: list.current.scrollHeight,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                .matches
                ? 'auto'
                : 'smooth',
            }),
          );
        }}
      >
        {selected && (
          <div className="docReplyingTo">
            {selected.author} 님에게 답글
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReplyTo('')}
            >
              취소
            </Button>
          </div>
        )}
        <div className="docCommentInput">
          <label className="sr-only" htmlFor="document-comment">
            {selected ? '답글' : '코멘트'}
          </label>
          <textarea
            id="document-comment"
            ref={input}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
            }}
            placeholder={
              selected ? '답글을 남겨 주세요' : '코멘트를 남겨 주세요'
            }
          />
          <footer>
            <small>리뷰어와 참조자만 코멘트를 쓸 수 있어요</small>
            <Button type="submit" variant="outline" disabled={!text.trim()}>
              등록
            </Button>
          </footer>
        </div>
        {error && (
          <p role="alert" className="docViewError">
            {error}
          </p>
        )}
      </form>
    </aside>
  );
}
