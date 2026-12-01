import { useState } from 'react';
import { Button } from '../ui/button';
import { WorkspaceDialog } from './WorkspaceDialog';
import { DynamicEditor } from './DynamicEditor';
import type { CustomTemplate } from './customTemplates';

export function TemplateEditorDialog({
  initial,
  onClose,
  onSave,
  nameTaken,
}: {
  initial: CustomTemplate;
  onClose: () => void;
  onSave: (template: CustomTemplate) => boolean;
  nameTaken: (name: string) => boolean;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const invalid = !draft.name.trim() || nameTaken(draft.name.trim());
  return (
    <WorkspaceDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="템플릿 편집"
      wide
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (invalid) return;
          if (
            onSave({
              ...draft,
              name: draft.name.trim(),
              description: draft.description.trim(),
            })
          )
            onClose();
          else
            setError(
              '템플릿을 저장하지 못했어요. 입력한 내용을 유지했으니 다시 시도해 주세요.',
            );
        }}
      >
        <label className="field">
          템플릿 이름
          <input
            required
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label className="field">
          설명
          <textarea
            rows={2}
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
          />
        </label>
        <p className="mb-3 text-sm text-muted-foreground">
          문서에 반복해서 사용할 본문을 작성하세요. / 를 누르면 블록을 추가할 수
          있어요.
        </p>
        <div className="min-h-56 rounded-xl border py-4">
          <DynamicEditor
            body={draft.body}
            sections={draft.sections}
            editable
            onChange={(content) => {
              setDraft((current) => ({ ...current, ...content }));
              return true;
            }}
          />
        </div>
        {draft.name.trim() && nameTaken(draft.name.trim()) && (
          <p role="alert">같은 이름의 템플릿이 있어요.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="actions mt-5">
          <Button type="button" variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button disabled={invalid}>템플릿 저장</Button>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
