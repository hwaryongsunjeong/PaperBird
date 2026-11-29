import { FloatingLayer } from './FloatingLayer';
import { useId, useState, useRef, useEffect } from 'react';
import {
  submissionMessage,
  type Template,
  type TreeItem,
} from '@paperbird/schemas';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
  Ellipsis,
  ClipboardList,
  Target,
  CalendarDays,
  Code2,
  Users,
  ChartColumn,
} from 'lucide-react';
import { Button, Menu } from './UI';
import * as c from './workspace.css';
export function TemplateIcon({ category }: { category: string }) {
  const Icon =
    {
      보고: ChartColumn,
      회의: CalendarDays,
      개발: Code2,
      '계획·전략': Target,
      '인사·운영': Users,
    }[category] ?? ClipboardList;
  return <Icon size={20} />;
}
export function TemplateCard({
  template: t,
  onSelect,
}: {
  template: Template;
  onSelect: () => void;
}) {
  return (
    <button className={c.card} onClick={onSelect}>
      <span className={c.cardBody}>
        <span className={c.tile}>
          <TemplateIcon category={t.category} />
        </span>
        <span>
          <strong>{t.name}</strong>
          <small className={c.location}>{t.category}</small>
        </span>
      </span>
      <span className={c.cover} aria-hidden>
        <span className={c.sheet} style={{ display: 'block' }}>
          {t.sections.slice(0, 3).map((s, i) => (
            <i key={s.id} style={{ width: 86 - i * 13 + '%' }} />
          ))}
        </span>
      </span>
    </button>
  );
}
export function MissingNotice({ fields }: { fields: string[] }) {
  return fields.length ? (
    <div className={c.formError} role="alert">
      <p>{submissionMessage}</p>
      <p>{fields.join(' · ')}</p>
    </div>
  ) : null;
}
export function DocumentTree({
  items,
  open,
  current,
  child,
  more,
  move,
  userId,
}: {
  items: TreeItem[];
  open: (id: string) => void;
  current?: string;
  child?: (id: string) => void;
  move?: (source: string, target: string) => void;
  userId?: string;
  more?: (id: string) => void;
}) {
  const [source, setSource] = useState<string | null>(null),
    [target, setTarget] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [peek, setPeek] = useState<{
    doc: TreeItem;
    anchor: HTMLElement;
  } | null>(null);
  const previewId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function hide() {
    clearTimeout(timer.current);
    setPeek(null);
  }
  function show(doc: TreeItem, node: HTMLElement) {
    if (!more) return;
    clearTimeout(timer.current);

    timer.current = setTimeout(
      () =>
        setPeek({
          doc,
          anchor: node,
        }),
      380,
    );
  }
  function canDrop(source: string | null, destination: string) {
    if (!source || !move) return false;
    let current: string | null = destination;
    while (current) {
      if (current === source) return false;
      current = items.find((d) => d.document_id === current)?.parent_id ?? null;
    }
    return true;
  }
  function children(parent: string | null): React.ReactNode {
    return (
      <ul className={c.treeUl}>
        {items
          .filter((x) => x.parent_id === parent)
          .map((d) => {
            const id = d.document_id,
              has = items.some((x) => x.parent_id === id),
              expanded = !hidden.includes(id);
            return (
              <li key={id}>
                <div
                  draggable={!!move && !!userId && d.authors.includes(userId)}
                  onDragStart={(e) => {
                    if (!move) return;
                    hide();
                    setSource(id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', id);
                  }}
                  onDragOver={(e) => {
                    if (canDrop(source, id)) {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      setTarget(id);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (
                      !e.currentTarget.contains(e.relatedTarget as Node | null)
                    )
                      setTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (source && canDrop(source, id)) move?.(source, id);
                    setSource(null);
                    setTarget(null);
                  }}
                  onDragEnd={() => {
                    setSource(null);
                    setTarget(null);
                  }}
                  onMouseEnter={(e) => show(d, e.currentTarget)}
                  onMouseLeave={hide}
                  onFocus={(e) => show(d, e.currentTarget)}
                  onBlur={hide}
                  className={
                    c.treeRow +
                    ' ' +
                    (target === id
                      ? c.dropTarget
                      : source === id
                        ? c.draggedRow
                        : '') +
                    ' ' +
                    (id === current ? c.active : '')
                  }
                >
                  {has ? (
                    <Button
                      variant="icon"
                      aria-label={expanded ? '하위 접기' : '하위 펼치기'}
                      aria-expanded={expanded}
                      onClick={() =>
                        setHidden(
                          expanded
                            ? [...hidden, id]
                            : hidden.filter((x) => x !== id),
                        )
                      }
                    >
                      {expanded ? (
                        <ChevronDown size={13} />
                      ) : (
                        <ChevronRight size={13} />
                      )}
                    </Button>
                  ) : (
                    <FileText size={14} />
                  )}
                  <Button
                    className={c.treeText}
                    aria-current={id === current ? 'page' : undefined}
                    onClick={() => open(id)}
                  >
                    <span className={c.ellipsis}>
                      {d.title || '제목 없는 문서'}
                    </span>
                  </Button>
                  {d.is_submitted === false && (
                    <small className={c.small}>초안</small>
                  )}
                  <span
                    className={c.treeAction}
                    onFocus={hide}
                    onPointerEnter={hide}
                    onClick={hide}
                  >
                    {child && (
                      <Button
                        aria-label="하위 문서 추가"
                        variant="icon"
                        onClick={() => child(id)}
                      >
                        <Plus size={14} />
                      </Button>
                    )}
                    {more && (
                      <Menu
                        label="문서 더보기"
                        variant="icon"
                        trigger={<Ellipsis size={14} />}
                        choices={[
                          { label: '문서 열기', run: () => open(id) },
                          { label: '문서 작업 보기', run: () => more(id) },
                        ]}
                      />
                    )}
                  </span>
                </div>
                {has && expanded && children(id)}
              </li>
            );
          })}
      </ul>
    );
  }
  return (
    <>
      {children(null)}
      {peek && (
        <FloatingLayer
          anchor={peek.anchor}
          side
          id={previewId}
          role="tooltip"
          className={c.hoverPreview}
        >
          <strong>
            <FileText size={16} /> {peek.doc.title || '제목 없는 문서'}
          </strong>
          <p>작성자 {peek.doc.authors.join(', ')}</p>
          <small>{peek.doc.updated_at.slice(0, 10)} 수정</small>
        </FloatingLayer>
      )}
    </>
  );
}
