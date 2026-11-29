import {
  submissionMessage,
  type Template,
  type TreeItem,
} from '@paperbird/schemas';
import { card } from './workspace.css';
export function TemplateCard({
  template,
  onSelect,
}: {
  template: Template;
  onSelect: () => void;
}) {
  return (
    <button className={card} onClick={onSelect}>
      <small>{template.category}</small>
      <strong>{template.name}</strong>
      <span>{template.description}</span>
    </button>
  );
}
export function MissingNotice({ fields }: { fields: string[] }) {
  return fields.length ? (
    <div role="alert">
      <p>{submissionMessage}</p>
      <p>{fields.join(' · ')}</p>
    </div>
  ) : null;
}
export function DocumentTree({
  items,
  open,
}: {
  items: TreeItem[];
  open: (id: string) => void;
}) {
  const children = (parent: string | null): React.ReactNode => (
    <ul>
      {items
        .filter((d) => d.parent_id === parent)
        .map((d) => (
          <li key={d.document_id}>
            <button onClick={() => open(d.document_id)}>
              {d.title || '제목 없는 문서'}
            </button>
            {children(d.document_id)}
          </li>
        ))}
    </ul>
  );
  return children(null);
}
