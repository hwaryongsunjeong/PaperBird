'use client';
import dynamic from 'next/dynamic';
import { useRef, useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  documentSchema,
  getSubmissionReadiness,
  templateSchema,
  type Document,
  type TreeItem,
  type User,
} from '@paperbird/schemas';
import { request } from './client';
import { MissingNotice } from './DocumentParts';
import { Button, Menu, Input, Dialog, Select, Badge } from './UI';
import { body } from './ui.css';
import * as c from './workspace.css';
import {
  CloudCheck,
  Ellipsis,
  PenLine,
  Eye,
  Check,
  Save,
  CalendarDays,
  UserRound,
  FileText,
} from 'lucide-react';
const Editor = dynamic(() => import('./SectionEditor'), { ssr: false });
export function DocumentView({
  initial,
  user,
  items,
  createChild,
  removed,
  showActions,
  clearActions,
}: {
  initial: Document;
  user: User;
  items: TreeItem[];
  createChild: () => void;
  removed: () => void;
  showActions: boolean;
  clearActions: () => void;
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
      if (kind === 'delete') {
        await request(user, endpoint, { parse: () => null }, 'DELETE');
        refresh();
        removed();
        return;
      }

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

  function close() {
    setDialog('');
    clearActions();
  }
  function openDialog(value: string) {
    clearActions();
    setDialog(value);
  }
  const actions = [
    { label: '이동', run: () => openDialog('move') },
    { label: '템플릿으로 저장', run: () => openDialog('template') },
    { label: '하위 문서 만들기', run: createChild },
    {
      label: '초안 삭제',
      disabled: doc.created_by !== user.id || doc.is_submitted,
      run: () => openDialog('delete'),
    },
  ];
  const descendants = new Set([doc.document_id]);
  for (const item of items) {
    let node: TreeItem | undefined = item;
    while (node) {
      if (descendants.has(node.document_id)) {
        descendants.add(item.document_id);
        break;
      }
      node = items.find((x) => x.document_id === node?.parent_id);
    }
  }
  return (
    <article>
      <header className={c.between}>
        <div className={c.row}>
          <FileText size={18} />
          <strong>{doc.type ? '보고서 문서' : '워크스페이스 문서'}</strong>
        </div>
        <div className={c.row}>
          <span className={c.small} role="status">
            <CloudCheck size={14} /> {state}
          </span>
          {canEdit && (
            <>
              <Button variant="secondary" onClick={() => setEdit(!edit)}>
                {edit ? <Eye size={15} /> : <PenLine size={15} />}{' '}
                {edit ? '읽기 화면' : '편집'}
              </Button>
              {edit && (
                <>
                  <Button
                    variant="secondary"
                    disabled={action.isPending}
                    onClick={() => action.mutate('save')}
                  >
                    <Save size={14} />
                    임시저장
                  </Button>
                  <Button
                    variant="solid"
                    disabled={action.isPending}
                    onClick={() => action.mutate('submit')}
                  >
                    <Check size={15} />
                    제출
                  </Button>
                </>
              )}
              <Menu
                label="페이지 더보기"
                variant="icon"
                trigger={<Ellipsis size={18} />}
                choices={actions}
              />
            </>
          )}
        </div>
      </header>
      <div className={c.paper}>
        <div className={c.paperBar}>
          <Badge status={doc.status} />
          <small className={c.small}>
            <UserRound size={13} /> {doc.authors.join(', ')}
          </small>
          <time className={c.small} dateTime={initial.updated_at}>
            {initial.updated_at.slice(0, 10)} 수정
          </time>
        </div>
        <div className={c.paperBody}>
          {canEdit && edit ? (
            <Input
              disabled={action.isPending}
              className={c.titleInput}
              placeholder="문서 제목"
              aria-label="문서 제목"
              value={doc.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          ) : (
            <h1>{doc.title || '제목 없는 문서'}</h1>
          )}
          <div className={c.row}>
            <CalendarDays size={15} />
            {edit && canEdit ? (
              (['period_start', 'period_end'] as const).map((k, i) => (
                <label className={c.small} key={k}>
                  {i ? '종료일' : '시작일'}{' '}
                  <Input
                    disabled={action.isPending}
                    type="date"
                    value={doc[k] ?? ''}
                    onChange={(e) => change({ [k]: e.target.value || null })}
                  />
                </label>
              ))
            ) : (
              <small>
                {doc.period_start ?? '기간 미정'} –{' '}
                {doc.period_end ?? '기간 미정'}
              </small>
            )}
          </div>
          {doc.sections.map((s) => (
            <section className={c.docSection} key={s.section_id}>
              <div className={c.row}>
                <h2>{s.heading}</h2>
                {doc.required_section_ids.includes(s.section_id) && (
                  <small className={c.small}>필수</small>
                )}
              </div>
              <Editor
                content={s.content}
                editable={edit && canEdit && !action.isPending}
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
        </div>
      </div>
      <MissingNotice fields={notice} />
      {action.error &&
        !dialog &&
        (!notice.length || !action.error.message.includes('필수 항목')) && (
          <p role="alert">{action.error.message}</p>
        )}
      {(dialog || showActions) && (
        <Dialog
          title={
            dialog === 'move'
              ? '문서 이동'
              : dialog === 'template'
                ? '워크스페이스 템플릿 저장'
                : dialog === 'delete'
                  ? '초안 삭제'
                  : '문서 작업'
          }
          close={close}
        >
          <div className={body}>
            {!dialog ? (
              canEdit ? (
                actions.map((x) => (
                  <Button key={x.label} disabled={x.disabled} onClick={x.run}>
                    {x.label}
                  </Button>
                ))
              ) : (
                <p>읽기 권한으로 보고 있습니다.</p>
              )
            ) : (
              <>
                {dialog === 'move' ? (
                  <>
                    <p>{doc.title || '제목 없는 문서'}</p>
                    <small>이동할 상위 문서</small>
                    <Select
                      label="상위 문서 선택"
                      value={parent}
                      onChange={setParent}
                      options={[
                        { value: '', label: '개발 스튜디오 (최상위)' },
                        ...items
                          .filter(
                            (x) =>
                              !descendants.has(x.document_id) &&
                              x.authors.includes(user.id),
                          )
                          .map((x) => ({
                            value: x.document_id,
                            label: x.title || '제목 없는 문서',
                          })),
                      ]}
                    />
                  </>
                ) : dialog === 'template' ? (
                  <label>
                    템플릿 이름
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                ) : (
                  <p>이 초안을 삭제할까요? 삭제한 문서는 복구할 수 없습니다.</p>
                )}
                {action.error && <p role="alert">{action.error.message}</p>}
                <div className={c.row}>
                  <Button variant="secondary" onClick={close}>
                    취소
                  </Button>
                  <Button
                    variant="solid"
                    disabled={
                      action.isPending ||
                      (dialog === 'template' && !name.trim())
                    }
                    onClick={() => action.mutate(dialog)}
                  >
                    {dialog === 'move'
                      ? '여기로 이동'
                      : dialog === 'template'
                        ? '저장'
                        : '삭제'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </Dialog>
      )}
    </article>
  );
}
