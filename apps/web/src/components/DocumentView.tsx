'use client';
import { workspacePath } from './routes';
import dynamic from 'next/dynamic';
import { useRef, useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  documentSchema,
  getSubmissionReadiness,
  templateSchema,
  type Document,
  type Template,
  type TreeItem,
  type User,
} from '@paperbird/schemas';
import { request } from './client';
import { Gallery } from './Gallery';
import type { Format, FormatCommand } from './SectionEditor';
import {
  FileText,
  Bold,
  Italic,
  Underline,
  List,
  Table2,
  Image as ImageIcon,
  MessageSquare,
  Undo,
  Redo,
  LayoutTemplate,
  Type,
} from 'lucide-react';
import { DocumentTree, MissingNotice } from './DocumentParts';
import { Button, Menu, Input, Dialog, Badge, Tooltip } from './UI';
import { body } from './ui.css';
import * as c from './workspace.css';
import {
  Link as LinkIcon,
  Users,
  CloudCheck,
  Ellipsis,
  PenLine,
  Check,
  CalendarDays,
  UserRound,
} from 'lucide-react';
const Editor = dynamic(() => import('./SectionEditor'), { ssr: false });
export function DocumentView({
  initial,
  spaceName,
  breadcrumb,
  templates,
  suggested,
  user,
  items,
  createChild,
  removed,
  showActions,
  clearActions,
}: {
  initial: Document;
  spaceName: string;
  breadcrumb: React.ReactNode;
  templates: Template[];
  suggested: Template | null;
  user: User;
  items: TreeItem[];
  createChild: () => void;
  removed: () => void;
  showActions: boolean;
  clearActions: () => void;
}) {
  const paperRef = useRef<HTMLDivElement>(null);
  const [railRight, setRailRight] = useState(12);
  useEffect(() => {
    const node = paperRef.current;
    if (!node) return;
    const update = () =>
      setRailRight(
        editorRailRight(window.innerWidth, node.getBoundingClientRect().right),
      );
    update();
    const watcher = new ResizeObserver(update);
    watcher.observe(node);
    window.addEventListener('resize', update);
    return () => {
      watcher.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  const [railOpen, setRailOpen] = useState(true);
  const [doc, setDoc] = useState(initial),
    [edit, setEdit] = useState(!initial.is_submitted),
    [notice, setNotice] = useState<string[]>([]),
    [state, setState] = useState(
      initial.is_submitted ? '저장됨' : '임시저장됨',
    ),
    [dialog, setDialog] = useState(''),
    [parent, setParent] = useState(doc.parent_id ?? ''),
    [name, setName] = useState('');
  const [moveSearch, setMoveSearch] = useState<string | null>(null);
  const [panel, setPanel] = useState(
    !initial.template_id && !initial.is_submitted,
  );
  const [panelTemplate, setPanelTemplate] = useState<Template | null>(
    suggested,
  );
  const format = useRef<Format | null>(null);
  function runFormat(command: FormatCommand) {
    format.current?.(command);
  }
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
      if (kind.startsWith('apply/')) {
        const saved = await request(
          user,
          endpoint + '/templates/' + encodeURIComponent(kind.slice(6)),
          documentSchema,
          'POST',
        );
        latest.current = saved;
        lastSaved.current = saved;
        setDoc(saved);
        setPanel(false);
        format.current = null;
        setState('임시저장됨');
        refresh();
        return;
      }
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

  async function copyLink() {
    const url = new URL(
      workspacePath('doc', doc.space_id, doc.document_id),
      location.origin,
    );
    try {
      await navigator.clipboard.writeText(url.toString());
      setState('링크 복사됨');
    } catch {
      setState('클립보드를 사용할 수 없습니다.');
    }
  }
  function close() {
    setDialog('');
    clearActions();
  }
  function openDialog(value: string) {
    clearActions();
    if (value === 'move') {
      setParent(doc.parent_id ?? '');
      setMoveSearch(null);
    }
    setDialog(value);
  }
  const actions = [
    { label: '임시저장', run: () => action.mutate('save') },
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
      <header className={c.pageHead}>
        {breadcrumb}
        <div className={c.row}>
          <span className={c.small} role="status">
            <CloudCheck size={14} /> {state}
          </span>
          {canEdit && (
            <>
              {edit ? (
                <>
                  <Button
                    variant="primary"
                    disabled={action.isPending}
                    onClick={() => action.mutate('submit')}
                  >
                    <Check size={14} />
                    게시
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEdit(false);
                      setPanel(false);
                    }}
                  >
                    닫기
                  </Button>
                </>
              ) : (
                <Button variant="secondary" onClick={() => setEdit(true)}>
                  <PenLine size={14} />
                  편집
                </Button>
              )}
            </>
          )}
          <Menu
            label="공유 정보"
            variant="secondary"
            trigger={
              <>
                <Users size={14} />
                공유
              </>
            }
            note={
              '작성자: ' +
              doc.authors.join(', ') +
              ' · 참조자: ' +
              (doc.reader_ids.join(', ') || '없음')
            }
            choices={[{ label: '문서 링크 복사', run: () => void copyLink() }]}
          />
          <Button
            variant="icon"
            aria-label="문서 링크 복사"
            onClick={() => void copyLink()}
          >
            <LinkIcon size={15} />
          </Button>
          {canEdit && (
            <Menu
              label="페이지 더보기"
              variant="icon"
              trigger={<Ellipsis size={18} />}
              choices={actions}
            />
          )}
        </div>
      </header>
      {edit && canEdit && <FormatToolbar onCommand={runFormat} />}
      <div className={c.editorColumns}>
        <div ref={paperRef} className={c.paper}>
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
            <div className={c.byline}>
              <Menu
                label="작성자 정보"
                trigger={
                  <>
                    <UserRound size={15} />
                    {doc.authors.join(', ')}
                  </>
                }
                note={doc.authors.join(', ')}
                choices={[]}
              />
              <Badge status={doc.status} />
              <time>{initial.updated_at.slice(0, 10)}</time>
            </div>
            <details open={doc.template_id !== null || undefined}>
              <summary>문서 속성</summary>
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
                        onChange={(e) =>
                          change({ [k]: e.target.value || null })
                        }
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
            </details>
            {doc.sections.map((s) => (
              <section
                className={c.docSection}
                id={s.section_id}
                key={s.section_id}
              >
                <div className={c.row}>
                  {(doc.template_id || s.heading !== '본문') && (
                    <h2>
                      {s.heading}{' '}
                      {!edit && (
                        <a
                          className={c.headingAnchor}
                          aria-label={s.heading + ' 위치 링크'}
                          href={
                            workspacePath(
                              'doc',
                              doc.space_id,
                              doc.document_id,
                            ) +
                            '#' +
                            encodeURIComponent(s.section_id)
                          }
                        >
                          #
                        </a>
                      )}
                    </h2>
                  )}
                  {doc.required_section_ids.includes(s.section_id) && (
                    <small className={c.small}>필수</small>
                  )}
                </div>
                <Editor
                  onActivate={(fn, focused) => {
                    if (focused || !format.current) format.current = fn;
                  }}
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
        {edit && canEdit && !doc.template_id && (
          <div className={c.quickTemplates}>
            {templates.slice(0, 3).map((t) => (
              <Button
                key={t.id}
                variant="secondary"
                onClick={() => {
                  setPanelTemplate(t);
                  setPanel(true);
                }}
              >
                {t.name}
              </Button>
            ))}
            <Button
              variant="secondary"
              onClick={() => {
                setPanelTemplate(null);
                setPanel(true);
              }}
            >
              <LayoutTemplate size={14} />
              템플릿 전체 보기
            </Button>
          </div>
        )}
        {edit && (
          <aside
            style={{ right: railRight }}
            className={c.editorRail + ' ' + (panel ? c.railWithPanel : '')}
            aria-label="페이지 보조 도구"
          >
            <Button
              variant="icon"
              aria-expanded={railOpen}
              aria-label={railOpen ? '도구 접기' : '도구 펼치기'}
              onClick={() => setRailOpen(!railOpen)}
            >
              {railOpen ? '›' : '‹'}
            </Button>
            {railOpen && (
              <>
                <Menu
                  label="목차"
                  variant="icon"
                  trigger={<List size={16} />}
                  choices={doc.sections.map((section) => ({
                    id: section.section_id,
                    label: section.heading,
                    run: () =>
                      document
                        .getElementById(section.section_id)
                        ?.scrollIntoView({ block: 'center' }),
                  }))}
                />
                <Menu
                  label="문서 정보"
                  variant="icon"
                  trigger={<FileText size={16} />}
                  choices={[]}
                  note={
                    doc.authors.join(', ') + ' · ' + doc.updated_at.slice(0, 10)
                  }
                />
                <Menu
                  label="댓글"
                  variant="icon"
                  trigger={<MessageSquare size={16} />}
                  choices={[]}
                  note="댓글 기능은 준비 중입니다."
                />
              </>
            )}
          </aside>
        )}
        {edit && panel && (
          <Gallery
            key={panelTemplate?.id ?? 'all'}
            initial={panelTemplate}
            templates={templates}
            pending={action.isPending}
            loading={false}
            close={() => setPanel(false)}
            create={(id) => {
              if (id) action.mutate('apply/' + id);
            }}
            error={action.error?.message}
          />
        )}
      </div>
      <MissingNotice fields={notice} />
      {action.error &&
        !dialog &&
        (!notice.length || !action.error.message.includes('필수 항목')) && (
          <p role="alert">{action.error.message}</p>
        )}
      {(dialog || showActions) && (
        <Dialog
          wide={dialog === 'move'}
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
                    <p>
                      ‘{doc.title || '제목 없는 문서'}’의 새 위치를 선택하세요.
                    </p>
                    <div className={c.row}>
                      <Button
                        aria-pressed={moveSearch === null}
                        onClick={() => setMoveSearch(null)}
                      >
                        트리에서 찾기
                      </Button>
                      <Button
                        aria-pressed={moveSearch !== null}
                        onClick={() => setMoveSearch('')}
                      >
                        제목 검색
                      </Button>
                    </div>
                    <small>대상 공간</small>
                    <Button variant="secondary" onClick={() => setParent('')}>
                      {spaceName} · 최상위
                    </Button>
                    <div className={c.moveTree}>
                      {moveSearch !== null && (
                        <Input
                          aria-label="목적지 검색"
                          value={moveSearch}
                          onChange={(e) => setMoveSearch(e.target.value)}
                        />
                      )}
                      <DocumentTree
                        open={setParent}
                        current={parent}
                        items={items
                          .filter(
                            (x) =>
                              !descendants.has(x.document_id) &&
                              x.authors.includes(user.id) &&
                              (!moveSearch || x.title.includes(moveSearch)),
                          )
                          .map((x) => ({
                            ...x,
                            parent_id: moveSearch ? null : x.parent_id,
                          }))}
                      />
                    </div>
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
                      (dialog === 'move' && parent === (doc.parent_id ?? '')) ||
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

function FormatToolbar({
  onCommand,
}: {
  onCommand: (key: FormatCommand) => void;
}) {
  return (
    <div className={c.toolbar} role="toolbar" aria-label="본문 서식">
      <Menu
        label="문단 서식"
        trigger={
          <>
            <Type size={15} />
            본문 ▾
          </>
        }
        choices={(
          ['paragraph', 'heading', 'heading2', 'heading3'] as const
        ).map((k, i) => ({
          label: i ? '제목 ' + i : '본문',
          run: () => onCommand(k),
        }))}
      />
      <Menu
        label="목록"
        trigger={<List size={16} />}
        choices={[
          { label: '글머리 목록', run: () => onCommand('bulletListItem') },
          { label: '번호 목록', run: () => onCommand('numberedListItem') },
          { label: '체크리스트', run: () => onCommand('checkListItem') },
        ]}
      />
      <Menu
        label="문단 정렬"
        trigger="정렬 ▾"
        choices={(['left', 'center', 'right'] as const).map((k, i) => ({
          label: ['왼쪽', '가운데', '오른쪽'][i],
          run: () => onCommand(k),
        }))}
      />
      <Menu
        label="글자색"
        trigger="색 ▾"
        choices={(['default', 'blue', 'red'] as const).map((k, i) => ({
          label: ['기본', '파랑', '빨강'][i],
          run: () => onCommand(k),
        }))}
      />
      <Menu
        label="표 크기"
        placement="grid"
        trigger={<Table2 size={16} />}
        choices={Array.from({ length: 9 }, (_, i) => {
          const rows = Math.floor(i / 3) + 1,
            cols = (i % 3) + 1;
          return {
            label: rows + '행 × ' + cols + '열',
            run: () => onCommand(`table:${rows}x${cols}`),
          };
        })}
      />
      {(
        [
          { key: 'bold', label: '굵게', Icon: Bold },
          { key: 'italic', label: '기울임', Icon: Italic },
          { key: 'underline', label: '밑줄', Icon: Underline },

          { key: 'image', label: '이미지', Icon: ImageIcon },
          { key: 'callout', label: '콜아웃', Icon: MessageSquare },
          { key: 'undo', label: '실행 취소', Icon: Undo },
          { key: 'redo', label: '다시 실행', Icon: Redo },
        ] satisfies {
          key: FormatCommand;
          label: string;
          Icon: typeof Bold;
        }[]
      ).map(({ key, label, Icon }) => (
        <Tooltip
          key={key}
          label={
            label +
            ((
              {
                bold: ' (⌘/Ctrl+B)',
                italic: ' (⌘/Ctrl+I)',
                underline: ' (⌘/Ctrl+U)',
                undo: ' (⌘/Ctrl+Z)',
                redo: ' (⌘/Ctrl+Shift+Z)',
              } as Record<string, string>
            )[key] ?? '')
          }
        >
          <Button
            variant="icon"
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onCommand(key)}
          >
            <Icon size={16} />
          </Button>
        </Tooltip>
      ))}
    </div>
  );
}

export function editorRailRight(viewport: number, paperRight: number) {
  return Math.max(12, viewport - paperRight + 12);
}
