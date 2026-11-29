'use client';
import dynamic from 'next/dynamic';
import { useRef, useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  documentSchema,
  getSubmissionReadiness,
  templateSchema,
  statusLabels,
  type Document,
  type TreeItem,
  type User,
} from '@paperbird/schemas';
import { request } from './client';
import { MissingNotice } from './DocumentParts';
import { row } from './workspace.css';
const Editor = dynamic(() => import('./SectionEditor'), { ssr: false });
export function DocumentView({
  initial,
  user,
  items,
  createChild,
}: {
  initial: Document;
  user: User;
  items: TreeItem[];
  createChild: () => void;
}) {
  const [doc, setDoc] = useState(initial),
    [edit, setEdit] = useState(!initial.is_submitted),
    [notice, setNotice] = useState<string[]>([]),
    [state, setState] = useState(
      initial.is_submitted ? '저장됨' : '임시저장됨',
    ),
    [dialog, setDialog] = useState(''),
    [parent, setParent] = useState(doc.parent_id ?? ''),
    [name, setName] = useState('');
  const qc = useQueryClient();
  const endpoint = '/documents/' + doc.document_id;
  const canEdit =
    doc.authors.includes(user.id) &&
    !['pending_review', 'in_review'].includes(doc.status);
  const lastSaved = useRef(initial);
  const latest = useRef(doc),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    queue = useRef(Promise.resolve()),
    dirty = useRef(false);
  function refresh() {
    void qc.invalidateQueries({ queryKey: ['workspace', user.id] });
  }
  const saveMutation = useMutation({
    mutationFn: (d: Document) => {
      const previous = lastSaved.current;
      const sections = d.sections.filter(
        (section) => !previous.sections.includes(section),
      );
      return request(user, endpoint, documentSchema, 'PATCH', {
        ...(d.title !== previous.title && { title: d.title }),
        ...(d.period_start !== previous.period_start && {
          period_start: d.period_start,
        }),
        ...(d.period_end !== previous.period_end && {
          period_end: d.period_end,
        }),
        ...(sections.length > 0 && { sections }),
      });
    },
  });
  function flush() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return queue.current;
    const value = latest.current;
    dirty.current = false;
    const work = queue.current
      .catch(() => {})
      .then(async () => {
        try {
          const saved = await saveMutation.mutateAsync(value);
          lastSaved.current = value;
          if (latest.current === value)
            setState(saved.is_submitted ? '저장됨' : '임시저장됨');
          refresh();
        } catch (e) {
          dirty.current = true;
          setState(String(e));
          throw e;
        }
      });
    queue.current = work;
    return work;
  }
  function change(p: Partial<Document>) {
    const next = { ...latest.current, ...p };
    latest.current = next;
    setDoc(next);
    dirty.current = true;
    setState('저장 대기');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void flush().catch(() => {});
    }, 700);
  }
  const onLeave = useRef(flush);
  useEffect(() => {
    onLeave.current = flush;
  });
  useEffect(
    () => () => {
      void onLeave.current().catch(() => {});
    },
    [],
  );
  const action = useMutation({
    mutationFn: async (kind: string) => {
      await flush();
      if (kind === 'save') return;
      if (kind === 'submit') {
        const result = getSubmissionReadiness(latest.current);
        if (!result.canSubmit) {
          setNotice([
            ...result.missingFields.map(
              (f) =>
                ({
                  title: '문서 제목',
                  period_start: '시작일',
                  period_end: '종료일',
                })[f],
            ),
            ...result.missingSections.map(
              (id) =>
                doc.sections.find((s) => s.section_id === id)?.heading ?? id,
            ),
            ...result.reasons.map(() => '시작일은 종료일 이후일 수 없습니다.'),
          ]);
        }
        const saved = await request(
          user,
          endpoint + '/submit',
          documentSchema,
          'POST',
        );
        latest.current = saved;
        setDoc(saved);
        setState('저장됨');
        setNotice([]);
        setEdit(false);
      }
      if (kind === 'move') {
        const saved = await request(
          user,
          endpoint + '/move',
          documentSchema,
          'PATCH',
          { parent_id: parent || null },
        );
        latest.current = saved;
        setDoc(saved);
      }
      if (kind === 'template')
        await request(user, '/templates', templateSchema, 'POST', {
          document_id: doc.document_id,
          name,
          description: doc.title,
          category: doc.type ? '보고' : '프로젝트 관리',
          report_type: doc.type,
        });
      setDialog('');
      refresh();
    },
  });
  return (
    <article>
      <div className={row}>
        <span role="status">{state}</span>
        <span>{statusLabels[doc.status]}</span>
        {canEdit && (
          <>
            <button onClick={createChild}>하위 문서 만들기</button>
            <button onClick={() => setEdit(!edit)}>
              {edit ? '읽기 화면' : '편집'}
            </button>
            <button onClick={() => setDialog('move')}>이동</button>
            <button onClick={() => setDialog('template')}>
              템플릿으로 저장
            </button>
          </>
        )}
      </div>
      <fieldset disabled={action.isPending} style={{ border: 0, padding: 0 }}>
        {edit && canEdit ? (
          <>
            <label>
              문서 제목{' '}
              <input
                value={doc.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </label>
            <div className={row}>
              {(['period_start', 'period_end'] as const).map((k, i) => (
                <label key={k}>
                  {i ? '종료일' : '시작일'}{' '}
                  <input
                    type="date"
                    value={doc[k] ?? ''}
                    onChange={(e) => change({ [k]: e.target.value || null })}
                  />
                </label>
              ))}
            </div>
          </>
        ) : (
          <>
            <h1>{doc.title || '제목 없는 문서'}</h1>
            <p>
              {doc.period_start} – {doc.period_end}
            </p>
          </>
        )}
        {doc.sections.map((s) => (
          <section key={s.section_id}>
            <h2>{s.heading}</h2>
            <Editor
              editable={edit && canEdit && !action.isPending}
              content={s.content}
              onChange={(content) =>
                change({
                  sections: latest.current.sections.map((x) =>
                    x.section_id === s.section_id ? { ...x, content } : x,
                  ),
                })
              }
            />
          </section>
        ))}
        {edit && canEdit && (
          <div className={row}>
            <button onClick={() => action.mutate('save')}>임시저장</button>
            <button onClick={() => action.mutate('submit')}>제출</button>
          </div>
        )}
      </fieldset>
      <MissingNotice fields={notice} />
      {action.error &&
        (!notice.length || !action.error.message.includes('필수 항목')) && (
          <p role="alert">{action.error.message}</p>
        )}
      {dialog && (
        <dialog open>
          <h2>
            {dialog === 'move' ? '문서 이동' : '워크스페이스 템플릿 저장'}
          </h2>
          {dialog === 'move' ? (
            <label>
              상위 문서{' '}
              <select
                value={parent}
                onChange={(e) => setParent(e.target.value)}
              >
                <option value="">워크스페이스</option>
                {items
                  .filter((x) => x.document_id !== doc.document_id)
                  .map((x) => (
                    <option key={x.document_id} value={x.document_id}>
                      {x.title || '제목 없는 문서'}
                    </option>
                  ))}
              </select>
            </label>
          ) : (
            <label>
              템플릿 이름{' '}
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
          )}
          <button
            disabled={action.isPending}
            onClick={() => action.mutate(dialog)}
          >
            확인
          </button>
          <button onClick={() => setDialog('')}>취소</button>
        </dialog>
      )}
    </article>
  );
}
