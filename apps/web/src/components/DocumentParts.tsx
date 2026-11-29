import { useState } from 'react';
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
      <span className={c.cover} aria-hidden>
        <span className={c.sheet} style={{ display: 'block' }}>
          <TemplateIcon category={t.category} />
          {t.sections.slice(0, 3).map((s, i) => (
            <i key={s.id} style={{ width: 90 - i * 13 + '%' }} />
          ))}
        </span>
      </span>
      <span className={c.cardBody}>
        <small className={c.small}>{t.category}</small>
        <strong>{t.name}</strong>
        <span className={c.small}>{t.description}</span>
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
}: {
  items: TreeItem[];
  open: (id: string) => void;
  current?: string;
  child?: (id: string) => void;
  more?: (id: string) => void;
}) {
  const [hidden, setHidden] = useState<string[]>([]);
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
                  className={c.treeRow + ' ' + (id === current ? c.active : '')}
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
                  <span className={c.treeAction}>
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
  return children(null);
}
