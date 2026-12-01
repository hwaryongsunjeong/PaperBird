'use client';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { DocumentBody } from './DocumentBody';
import { PencilLine } from 'lucide-react';
import { decodeDocumentId } from './documentCatalog';
import { useDocument, type Doc } from './useDocument';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { Workspace, Field, Tabs } from './UI';
import { templates, blocks, defaultBody, people } from './fixtures';
export function Documents({
  base,
  space,
  id: routeId,
  edit,
  params,
}: {
  base: string;
  space: string;
  id: string;
  edit: boolean;
  params: Record<string, string>;
}) {
  const id = decodeDocumentId(routeId);
  const href = base + '/docs/' + encodeURIComponent(id);
  const [doc, setDoc] = useDocument(space, id, params),
    [tab, setTab] = useState(params.tab || '문서 정보'),
    [writing, setWriting] = useState(false),
    [candidate, setCandidate] = useState(params.confirm || ''),
    [reason, setReason] = useState(''),
    [comment, setComment] = useState(''),
    [filter, setFilter] = useState('전체'),
    [preview, setPreview] = useState(''),
    [q, search] = useState(''),
    [message, setMessage] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);
  const [chosenDialog, setDialog] = useState<
    'action' | 'finished' | 'closed' | null
  >(null);
  const dialog =
    chosenDialog ??
    ((edit && params.confirm) ||
    (!edit && params.reject && doc.status === '검토대기')
      ? 'action'
      : !edit && params.done && doc.status === '반려'
        ? 'finished'
        : 'closed');
  function update(change: Partial<Doc>) {
    const next = { ...doc, ...change };
    return setDoc(next);
  }
  return (
    <Workspace space={space} title={edit ? '문서 작성' : '문서 열람'}>
      <div className="actions editorActions">
        <Link href={base + '/board'}>
          ‹　보드　/　{edit ? '문서 작성' : '문서 열람'}
        </Link>
        <span className="chip">{doc.status}</span>
        {edit ? (
          <Button
            disabled={
              !doc.reviewer || ['확정', '검토대기'].includes(doc.status)
            }
            onClick={() => {
              if (!update({ status: '검토대기' })) return;
              setMessage('검토를 요청했어요.');
            }}
          >
            검토 요청
          </Button>
        ) : (
          <>
            <Link className="button" href={href + '/edit'}>
              편집
            </Link>
            <Button
              variant="outline"
              disabled={doc.status !== '검토대기'}
              onClick={() => update({ status: '확정' })}
            >
              확정
            </Button>
            <Button
              variant="outline"
              disabled={doc.status !== '검토대기'}
              onClick={() => setDialog('action')}
            >
              반려
            </Button>
          </>
        )}
      </div>
      <div className="split editorSplit">
        <div className="documentStage">
          <article className="paper">
            {edit ? (
              <>
                <Field name="제목">
                  <input
                    value={doc.title}
                    onChange={(e) => update({ title: e.target.value })}
                  />
                </Field>
                <div className="editorToolbar">
                  <Button
                    variant="outline"
                    type="button"
                    aria-pressed={writing}
                    onClick={() => setWriting(!writing)}
                  >
                    <PencilLine size={16} />
                    {writing ? '미리보기' : '본문 편집'}
                  </Button>
                </div>
                {!writing && <DocumentBody body={doc.body} />}
                <div hidden={!writing}>
                  <Field name="문서 본문">
                    <textarea
                      ref={area}
                      style={{ minHeight: 360 }}
                      value={doc.body}
                      onChange={(e) => update({ body: e.target.value })}
                    />
                  </Field>
                </div>
                <small>이 탭에 자동 저장</small>
              </>
            ) : (
              <>
                <h2>{doc.title}</h2>
                <DocumentBody body={doc.body} />
                {doc.reason && <p>반려 사유 · {doc.reason}</p>}
              </>
            )}
          </article>
        </div>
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
                  <fieldset className="priority">
                    <legend>우선순위</legend>
                    {['높음', '보통', '낮음'].map((rank, i) => (
                      <label key={rank}>
                        <input
                          name="priority"
                          type="radio"
                          value={rank}
                          checked={rank === doc.priority}
                          onChange={() => update({ priority: rank })}
                        />
                        <span
                          style={{
                            color: ['#b93d55', '#ab8626', '#358064'][i],
                          }}
                        >
                          ◆
                        </span>
                        {rank}
                      </label>
                    ))}
                  </fieldset>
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
                  <Button
                    variant="outline"
                    onClick={() => update({ cc: people })}
                  >
                    전체 추가
                  </Button>
                  <div className="referencePeople">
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
                  </div>
                </>
              ) : (
                <>
                  <input
                    aria-label="항목 검색"
                    placeholder="검색"
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                  {tab === '템플릿' && (
                    <Tabs
                      items={['전체', '보고서', '회의·회고']}
                      value={filter}
                      onChange={setFilter}
                    />
                  )}
                  <div
                    className="stack templateChoices"
                    onMouseLeave={() => setPreview('')}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget))
                        setPreview('');
                    }}
                  >
                    {tab === '템플릿' && preview && (
                      <aside className="choicePreview">
                        <small>템플릿 미리보기</small>
                        <h3>{preview}</h3>
                        <DocumentBody body={defaultBody} />
                      </aside>
                    )}
                    {(tab === '템플릿' ? templates : blocks)
                      .filter(
                        (x) =>
                          x.includes(q) &&
                          (tab !== '템플릿' ||
                            filter === '전체' ||
                            (filter === '회의·회고') ===
                              ['회의록', '회고'].includes(x)),
                      )
                      .map((x) => (
                        <Button
                          variant="outline"
                          key={x}
                          onMouseEnter={() => setPreview(x)}
                          onFocus={() => setPreview(x)}
                          onClick={() => {
                            if (tab === '템플릿') {
                              setCandidate(x);
                              setDialog('action');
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
                        </Button>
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
              <Button
                variant="outline"
                disabled={!comment.trim()}
                onClick={() => {
                  if (!update({ comments: [...doc.comments, comment.trim()] }))
                    return;
                  setComment('');
                }}
              >
                등록
              </Button>
            </>
          )}
        </aside>
      </div>
      <p role="status">{message}</p>
      <WorkspaceDialog
        title="반려했어요"
        open={dialog === 'finished'}
        onOpenChange={() => setDialog('closed')}
      >
        <p>작성자가 사유를 확인하고 문서를 수정할 수 있어요.</p>
        {doc.reason && <blockquote>{doc.reason}</blockquote>}
        <Button variant="outline" onClick={() => setDialog('closed')}>
          확인
        </Button>
      </WorkspaceDialog>
      <WorkspaceDialog
        title={edit ? '이 템플릿을 선택하시겠습니까?' : '문서를 반려할까요?'}
        open={dialog === 'action'}
        onOpenChange={() => setDialog('closed')}
      >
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
          <Button variant="outline" onClick={() => setDialog('closed')}>
            취소
          </Button>
          <Button
            disabled={!edit && !reason.trim()}
            onClick={() => {
              if (edit) {
                if (update({ title: candidate, body: defaultBody }))
                  setDialog('closed');
              } else {
                if (!update({ status: '반려', reason })) return;
                setMessage('반려했어요.');
                setDialog('finished');
              }
            }}
          >
            {edit ? '확인' : '반려하기'}
          </Button>
        </div>
      </WorkspaceDialog>
    </Workspace>
  );
}
