'use client';
import { useStored } from './useStored';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { Workspace, Field, Tabs } from './UI';
import { templates, blocks, defaultBody, people } from './fixtures';
type Doc = {
  title: string;
  body: string;
  status: string;
  reviewer: string;
  priority: string;
  cc: string[];
  reason: string;
  comments: string[];
};
export function Documents({
  base,
  space,
  id,
  edit,
  params,
}: {
  base: string;
  space: string;
  id: string;
  edit: boolean;
  params: Record<string, string>;
}) {
  const key = space + '/docs/' + id,
    href = base + '/docs/' + encodeURIComponent(id);
  const initial: Doc = {
    title: params.template || '11월 4주차 주간 보고',
    body: params.block ? params.block + '\n' : defaultBody,
    status: '작성한 문서',
    reviewer: '',
    priority: '보통',
    cc: [],
    reason: '',
    comments: [],
  };
  const [doc, setDoc] = useStored(key, initial),
    [tab, setTab] = useState(params.tab || '문서 정보'),
    [candidate, setCandidate] = useState(''),
    [reason, setReason] = useState(''),
    [comment, setComment] = useState(''),
    [q, search] = useState(''),
    [message, setMessage] = useState('');
  const modal = useRef<HTMLDialogElement>(null),
    area = useRef<HTMLTextAreaElement>(null);
  function update(change: Partial<Doc>) {
    const next = { ...doc, ...change };
    setDoc(next);
  }
  return (
    <Workspace space={space} title={edit ? '문서 작성' : '문서 열람'}>
      <div className="actions">
        <span className="chip">{doc.status}</span>
        {edit ? (
          <button
            className="primary"
            disabled={!doc.reviewer}
            onClick={() => {
              update({ status: '검토대기' });
              setMessage('검토를 요청했어요.');
            }}
          >
            검토 요청
          </button>
        ) : (
          <>
            <Link className="button" href={href + '/edit'}>
              편집
            </Link>
            <button onClick={() => update({ status: '확정' })}>확정</button>
            <button onClick={() => modal.current?.showModal()}>반려</button>
          </>
        )}
      </div>
      <div className="split">
        <article className="paper">
          {edit ? (
            <>
              <Field name="제목">
                <input
                  value={doc.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </Field>
              <Field name="문서 본문">
                <textarea
                  ref={area}
                  style={{ minHeight: 360 }}
                  value={doc.body}
                  onChange={(e) => update({ body: e.target.value })}
                />
              </Field>
              <small>이 탭에 자동 저장</small>
            </>
          ) : (
            <>
              <h2>{doc.title}</h2>
              <p>{doc.body}</p>
              {doc.reason && <p>반려 사유 · {doc.reason}</p>}
            </>
          )}
        </article>
        <aside className="panel">
          {edit ? (
            <>
              <Tabs
                items={['문서 정보', '템플릿', '블록']}
                value={tab}
                onChange={setTab}
              />
              {tab === '문서 정보' ? (
                <>
                  <Field name="우선순위">
                    <select
                      value={doc.priority}
                      onChange={(e) => update({ priority: e.target.value })}
                    >
                      {['높음', '보통', '낮음'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field name="리뷰어">
                    <select
                      value={doc.reviewer}
                      onChange={(e) => update({ reviewer: e.target.value })}
                    >
                      <option value="">팀장을 선택해 주세요</option>
                      <option>정하린</option>
                    </select>
                  </Field>
                  <h3>참조자</h3>
                  <button onClick={() => update({ cc: people })}>
                    전체 추가
                  </button>
                  {people.map((n) => (
                    <p key={n}>
                      <label>
                        <input
                          type="checkbox"
                          checked={doc.cc.includes(n)}
                          onChange={(e) =>
                            update({
                              cc: e.target.checked
                                ? [...doc.cc, n]
                                : doc.cc.filter((x) => x !== n),
                            })
                          }
                        />
                        {n}
                      </label>
                    </p>
                  ))}
                </>
              ) : (
                <>
                  <input
                    aria-label="항목 검색"
                    placeholder="검색"
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                  <div className="stack">
                    {(tab === '템플릿' ? templates : blocks)
                      .filter((x) => x.includes(q))
                      .map((x) => (
                        <button
                          key={x}
                          onClick={() => {
                            if (tab === '템플릿') {
                              setCandidate(x);
                              modal.current?.showModal();
                            } else {
                              const pos =
                                area.current?.selectionStart ?? doc.body.length;
                              update({
                                body:
                                  doc.body.slice(0, pos) +
                                  '\n' +
                                  x +
                                  '\n' +
                                  doc.body.slice(pos),
                              });
                            }
                          }}
                        >
                          {x}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2>코멘트</h2>
              {doc.comments.map((c, i) => (
                <p key={i}>{c}</p>
              ))}
              <Field name="코멘트">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </Field>
              <button
                disabled={!comment.trim()}
                onClick={() => {
                  update({ comments: [...doc.comments, comment.trim()] });
                  setComment('');
                }}
              >
                등록
              </button>
            </>
          )}
        </aside>
      </div>
      <p role="status">{message}</p>
      <dialog ref={modal}>
        <h2>{edit ? '이 템플릿을 선택하시겠습니까?' : '문서를 반려할까요?'}</h2>
        {edit ? (
          <p>기존 콘텐츠가 {candidate} 템플릿으로 교체돼요.</p>
        ) : (
          <Field name="반려 사유">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        )}
        <div className="actions">
          <button onClick={() => modal.current?.close()}>취소</button>
          <button
            className="primary"
            disabled={!edit && !reason.trim()}
            onClick={() => {
              if (edit) update({ title: candidate, body: defaultBody });
              else {
                update({ status: '반려', reason });
                setMessage('반려했어요.');
              }
              modal.current?.close();
            }}
          >
            {edit ? '확인' : '반려하기'}
          </button>
        </div>
      </dialog>
    </Workspace>
  );
}
