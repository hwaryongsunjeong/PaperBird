'use client';
import { Button } from '../ui/button';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Workspace, Tabs, Field } from './UI';
import { templates, defaultBody } from './fixtures';
import { DocumentBody } from './DocumentBody';
export function Omok({
  base,
  space,
  loading = false,
}: {
  base: string;
  space: string;
  loading?: boolean;
}) {
  const [text, T] = useState(''),
    [messages, M] = useState<string[]>([
      '겨울 이벤트 운영 결과와 이번 주 진행 사항을 정리하는 보고서를 작성하고 싶어요.',
    ]),
    [busy, B] = useState(loading),
    [choice, C] = useState('주간 보고');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => B(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);
  function send(s: string) {
    if (!s.trim() || busy) return;
    M((v) => [...v, s.trim()]);
    T('');
    B(true);
    timer.current = setTimeout(() => B(false), 450);
  }
  return (
    <Workspace title="오목이" space={space}>
      <div className="split omokStage">
        <section className="panel">
          <h2>추천 템플릿</h2>
          {messages.length > 0 && !busy ? (
            <>
              <Tabs items={templates.slice(0, 3)} value={choice} onChange={C} />
              <article className="paper">
                <span className="chip">미리보기</span>
                <h2>{choice}</h2>
                <p>{messages.at(-1)}</p>
                <DocumentBody body={defaultBody} />
              </article>
              <Link
                className="button primary"
                href={
                  base + '/docs/new/edit?template=' + encodeURIComponent(choice)
                }
              >
                이 문서로 시작
              </Link>
            </>
          ) : (
            <div className="loadingPaper" role="status">
              <div aria-hidden />
              <div aria-hidden />
              <div aria-hidden />
              {busy
                ? '템플릿을 찾는 중…'
                : '오목이에게 어떤 글이 필요한지 알려 주세요.'}
            </div>
          )}
        </section>
        <aside className="panel">
          <h2>오목이와 대화</h2>
          {messages.map((s, i) => (
            <p className="chatBubble" key={i}>
              {s}
            </p>
          ))}
          {messages.length > 0 && !busy && (
            <p>말씀하신 내용으로 시작할 템플릿을 골라 봤어요.</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <Field name="메시지">
              <textarea
                placeholder="어떤 내용의 문서를 쓸지 생각나는 대로 마음껏 적어 주세요"
                value={text}
                onChange={(e) => T(e.target.value)}
              />
            </Field>
            <div className="toolbar">
              <Button
                variant="outline"
                type="button"
                disabled={busy}
                onClick={() => send('주간 보고 쓰기')}
              >
                주간 보고 쓰기
              </Button>
              <Button disabled={busy || !text.trim()}>전송</Button>
            </div>
          </form>
        </aside>
      </div>
    </Workspace>
  );
}
