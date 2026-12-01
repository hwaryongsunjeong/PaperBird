'use client';
import { Button } from '../ui/button';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { save } from './fixtures';
import { createDocument } from './useDocument';
import { Workspace, Field } from './UI';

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
  const options = ['주간 보고', '성과 보고', '개선 보고'];
  const [text, T] = useState(''),
    [messages, M] = useState<string[]>([
      '이번 주에 겨울 이벤트 2차 열었는데 참여율이 목표보다 6%p 높았고, 로딩 시간 개선안은 안지호님이 만들어서 지금 팀장님 검토 기다리는 중이야. 결제 오류는 12/1 점검 때 핫픽스 들어가고. Steam 추천 비율이 82%로 지난주보다 4%p 떨어졌는데 최적화랑 버그 얘기가 많았어. 이걸로 주간 보고 쓰고 싶어.',
    ]),
    [busy, B] = useState(loading),
    [choice, C] = useState('주간 보고');
  const router = useRouter();
  const [saveError, setSaveError] = useState('');
  const title = choice === '주간 보고' ? '11월 5주차 주간 보고' : choice;
  const body =
    choice === '주간 보고'
      ? '1. 이번 주 요약\n겨울 이벤트 2차를 예정대로 열었고 참여율이 목표보다 6%p 높았다.\n로딩 시간 개선안은 팀장 검토를 기다리고 있다.\n\n2. 주요 진행 사항\n겨울 이벤트 2차 오픈 · 참여율 목표 대비 +6%p\n로딩 시간 최적화 개선안 · 검토 대기\n\n3. 이슈 및 리스크\nSteam 추천 비율이 82%로 지난주보다 4%p 떨어졌다.\n\n4. 다음 주 계획\n12/1 점검 때 결제 오류 핫픽스를 반영하고 유저 반응을 확인한다.'
      : choice === '성과 보고'
        ? '1. 이벤트 성과\n겨울 이벤트 참여율이 목표보다 6%p 높았다.\n\n2. 다음 목표\n패치 이후 참여율과 추천 비율을 비교한다.'
        : '1. 문제 상황\n저사양 기기의 로딩이 길어졌다.\n\n2. 개선안\n첫 화면 진입 시간을 줄이고 기기별 결과를 비교한다.';
  function startDocument() {
    const id = crypto.randomUUID();
    if (
      !save(space + '/docs/' + id, {
        ...createDocument(space, id),
        title,
        body,
      })
    ) {
      setSaveError('초안을 저장하지 못했어요. 다시 시도해 주세요.');
      return;
    }
    router.push(base + '/docs/' + id + '/edit');
  }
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
      <div className="actions editorActions">
        <Link href={base + '/board'}>‹　보드　/　오목이와 작성</Link>
        <small>작성 중</small>
        <Button disabled={busy} onClick={startDocument}>
          문서 작성 →
        </Button>
      </div>
      <div className="split omokStage">
        <section className="panel">
          <h2>
            {busy
              ? '오목이가 맞는 템플릿을 찾고 있어요'
              : '오목이가 추천한 템플릿'}
          </h2>
          {messages.length > 0 && !busy ? (
            <>
              <div className="recommendations">
                {options.map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={choice === name}
                    onClick={() => C(name)}
                  >
                    <small>
                      {name}　·　{[96, 74, 61][i]}% 일치
                    </small>
                    <b>{name}</b>
                    <span>
                      {
                        [
                          '이번 주 성과와 이슈, 다음 계획을 한 문서에 담아요',
                          '이벤트 결과와 유저 반응을 지표 중심으로 보여줘요',
                          '문제와 원인, 개선안 흐름으로 정리해요',
                        ][i]
                      }
                    </span>
                  </button>
                ))}
              </div>
              <article className="paper">
                <span className="chip">{choice} 템플릿</span>
                <h2>
                  {choice === '주간 보고' ? '11월 5주차 주간 보고' : choice}
                </h2>
                <DocumentBody body={body} />
              </article>
              <Button onClick={startDocument}>이 문서로 시작</Button>
              {saveError && <p role="alert">{saveError}</p>}
            </>
          ) : (
            <>
              <div className="recommendations skeletonCards" aria-hidden>
                <i />
                <i />
                <i />
              </div>
              <div className="loadingPaper" role="status">
                <div aria-hidden />
                <div aria-hidden />
                <div aria-hidden />
                {busy
                  ? '템플릿을 찾는 중…'
                  : '오목이에게 어떤 글이 필요한지 알려 주세요.'}
              </div>
            </>
          )}
        </section>
        <aside className="panel">
          <h2>오목이</h2>
          <small>쓸 내용을 편하게 던져 주세요</small>
          {messages.map((s, i) => (
            <p className="chatBubble" key={i}>
              {s}
            </p>
          ))}
          {messages.length > 0 && !busy && (
            <div className="recommendationResult">
              <b>✓　요청 내용을 읽었어요</b>
              <p>✓　템플릿을 찾았어요 · {choice}</p>
              <p>✓　내용을 항목별로 매핑했어요</p>
              <small>
                왼쪽에서 확인해 보세요. 고치고 싶은 곳이 있으면 말해 주세요.
              </small>
            </div>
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
