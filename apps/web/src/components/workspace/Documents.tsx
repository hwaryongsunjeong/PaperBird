'use client';
import { UserAvatar } from '../UserAvatar';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { FileText, LayoutTemplate } from 'lucide-react';
import { DynamicEditor } from './DynamicEditor';
import type { EditorActions } from './RichEditor';
import { blockContent } from './editorContent';
import { useCustomTemplates } from './useCustomTemplates';
import { customTemplate, libraryContent } from './customTemplates';
import { findTemplate } from './templateCatalog';
import { decodeDocumentId } from './documentCatalog';
import { useDocument, transition, type Doc } from './useDocument';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { Workspace, Field, Tabs } from './UI';
import { useReadReports } from './useReadReports';
import { useStored } from './useStored';
import { improvementComments } from './fixtures';
import { templates, blocks, people } from './fixtures';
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
  const [profile] = useStored('profile', { name: '이승열' });
  const [custom] = useCustomTemplates(space);
  const id = decodeDocumentId(routeId);
  useReadReports(space, edit ? undefined : 'docs/' + id);
  const href = base + '/docs/' + encodeURIComponent(id);
  const [doc, setDoc] = useDocument(space, id, params),
    [tab, setTab] = useState(
      params.tab || (params.block ? '블록' : '문서 정보'),
    ),
    [candidate, setCandidate] = useState(params.confirm || ''),
    [reason, setReason] = useState(''),
    [comment, setComment] = useState(''),
    [filter, setFilter] = useState('전체'),
    [preview, setPreview] = useState(
      params.tab === '템플릿' && !params.confirm ? '주간 보고' : '',
    ),
    [q, search] = useState(''),
    [message, setMessage] = useState('');
  const editorActions = useRef<EditorActions | null>(null);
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
  function move(target: string, reason = '') {
    const next = transition(doc, target, doc.reviewer, reason);
    return next ? setDoc(next) : false;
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
              if (!move('검토대기')) return;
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
              onClick={() => move('확정')}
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
                <small className="paperMeta">
                  템플릿{' '}
                  {customTemplate(custom, params.template ?? '')?.name ||
                    findTemplate(params.template ?? '')?.name ||
                    params.template ||
                    '없음'}
                  　·　11월 30일 월요일 작성 시작
                </small>
                <Field name="제목">
                  <input
                    placeholder="제목 입력"
                    value={doc.title}
                    onChange={(e) => update({ title: e.target.value })}
                  />
                </Field>
                <DynamicEditor
                  key={space + '/' + id}
                  body={doc.body}
                  sections={doc.sections}
                  editable
                  onChange={update}
                  actionsRef={editorActions}
                />
                <small>이 탭에 자동 저장</small>
              </>
            ) : (
              <>
                <small className="chip">개선 보고</small>
                <h2>{doc.title}</h2>
                <DynamicEditor
                  key={space + '/' + id}
                  body={doc.body}
                  sections={doc.sections}
                />
                {doc.status === '반려' && doc.reason && (
                  <p>반려 사유 · {doc.reason}</p>
                )}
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
              >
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
                      className={
                        tab === '블록'
                          ? 'stack templateChoices blockChoices'
                          : 'stack templateChoices'
                      }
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
                          <DynamicEditor
                            key={preview}
                            {...libraryContent(preview, custom)}
                          />
                        </aside>
                      )}
                      {(tab === '템플릿'
                        ? [...templates, ...custom.map((item) => item.name)]
                        : blocks
                      )
                        .filter(
                          (x) =>
                            x.includes(q) &&
                            (tab !== '템플릿' ||
                              filter === '전체' ||
                              (filter === '회의·회고') ===
                                ['회의록', '회고'].includes(
                                  findTemplate(x)?.kind ?? x,
                                )),
                        )
                        .map((x) => (
                          <Button
                            variant="outline"
                            key={x}
                            disabled={
                              tab === '템플릿' &&
                              findTemplate(x)?.usable === false
                            }
                            title={
                              tab === '템플릿' &&
                              findTemplate(x)?.usable === false
                                ? '매주 금요일에 자동으로 만들어져요'
                                : undefined
                            }
                            onMouseEnter={() => setPreview(x)}
                            onFocus={() => setPreview(x)}
                            onClick={() => {
                              if (tab === '템플릿') {
                                setCandidate(x);
                                setDialog('action');
                              } else {
                                editorActions.current?.insert(blockContent(x));
                              }
                            }}
                          >
                            {tab === '템플릿' ? (
                              <LayoutTemplate size={16} />
                            ) : (
                              <FileText size={14} />
                            )}
                            <span>{x}</span>
                          </Button>
                        ))}
                    </div>
                  </>
                )}
              </Tabs>
            </>
          ) : (
            <>
              <h2>코멘트 {doc.comments.length}</h2>
              {doc.comments.map((entry, i) => {
                const comment =
                  typeof entry === 'string'
                    ? ((space === 'demo' && id === '로딩 시간 최적화 개선 보고'
                        ? improvementComments.find((c) => c.text === entry)
                        : undefined) ?? {
                        id: 'legacy-' + i,
                        author: '작성자 미기록',
                        role: '',
                        text: entry,
                      })
                    : entry;
                return (
                  <div key={comment.id} className="docComment">
                    <UserAvatar name={comment.author} />
                    <div>
                      <b>
                        {comment.author}
                        {comment.role && ' · ' + comment.role}
                      </b>
                      <p>{comment.text}</p>
                    </div>
                  </div>
                );
              })}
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
                  if (
                    !update({
                      comments: [
                        ...doc.comments,
                        {
                          id: crypto.randomUUID(),
                          author: profile.name,
                          role: '나',
                          text: comment.trim(),
                        },
                      ],
                    })
                  )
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
      {!!doc.history?.length && (
        <details>
          <summary>이전 반려 사유</summary>
          {doc.history.map((note, i) => (
            <p key={i}>{note}</p>
          ))}
        </details>
      )}
      <WorkspaceDialog
        className="text-center sm:max-w-[480px]"
        title="반려했어요"
        open={dialog === 'finished'}
        onOpenChange={() => setDialog('closed')}
      >
        <div className="successMark">✓</div>
        <p>작성자가 사유를 확인하고 문서를 수정할 수 있어요.</p>
        {doc.reason && <blockquote>{doc.reason}</blockquote>}
        <div className="actions">
          <Button variant="outline" onClick={() => setDialog('closed')}>
            문서 보기
          </Button>
          <Button asChild>
            <Link href={base + '/board'}>보드로 가기</Link>
          </Button>
        </div>
      </WorkspaceDialog>
      <WorkspaceDialog
        className={edit ? 'sm:max-w-[460px]' : 'sm:max-w-[560px]'}
        title={edit ? '이 템플릿을 선택하시겠습니까?' : '문서를 반려할까요?'}
        open={dialog === 'action'}
        onOpenChange={() => setDialog('closed')}
      >
        {edit ? (
          <p>기존 콘텐츠가 {candidate} 템플릿으로 교체돼요.</p>
        ) : (
          <div>
            <p>
              작성자가 수정할 수 있도록 사유를 남겨 주세요. 반려 사유는 문서와
              함께 전달돼요.
            </p>
            <div className="reasonChoices">
              {[
                '근거 보완 필요',
                '수치 확인 필요',
                '형식 수정',
                '일정 조정',
              ].map((note) => (
                <Button
                  type="button"
                  variant="outline"
                  key={note}
                  onClick={() => setReason(note)}
                >
                  {note}
                </Button>
              ))}
            </div>
            <Field name="반려 사유">
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          </div>
        )}
        <div className="actions">
          <Button variant="outline" onClick={() => setDialog('closed')}>
            취소
          </Button>
          <Button
            disabled={!edit && !reason.trim()}
            onClick={() => {
              if (edit) {
                if (
                  update({
                    title: candidate,
                    ...libraryContent(candidate, custom),
                  })
                )
                  setDialog('closed');
              } else {
                if (!move('반려', reason)) return;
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
