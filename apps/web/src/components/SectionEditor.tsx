'use client';
import {
  BlockNoteSchema,
  defaultBlockSpecs,
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu,
} from '@blocknote/core';
import { ko } from '@blocknote/core/locales';
import { BlockNoteView } from '@blocknote/mantine';
import {
  useCreateBlockNote,
  createReactBlockSpec,
  SuggestionMenuController,
  getDefaultReactSlashMenuItems,
} from '@blocknote/react';
import type { Document } from '@paperbird/schemas';
import '@blocknote/mantine/style.css';
import { calloutStyle } from './workspace.css';
const callout = createReactBlockSpec(
  { type: 'callout', propSchema: {}, content: 'inline' },
  {
    render: ({ contentRef }) => (
      <aside className={calloutStyle} ref={contentRef} />
    ),
  },
);
const schema = BlockNoteSchema.create({
  blockSpecs: { ...defaultBlockSpecs, callout: callout() },
});
type Content = Document['sections'][number]['content'];
export default function SectionEditor({
  content,
  editable,
  onChange,
}: {
  content: Content;
  editable: boolean;
  onChange: (v: Content) => void;
}) {
  const editor = useCreateBlockNote({
    schema,
    dictionary: ko,
    initialContent: content.length
      ? (content as (typeof schema.PartialBlock)[])
      : undefined,
  });
  return (
    <BlockNoteView
      editor={editor}
      editable={editable}
      theme="light"
      slashMenu={false}
      onChange={() => onChange(editor.document as Content)}
    >
      {editable && (
        <SuggestionMenuController
          triggerCharacter="/"
          getItems={async (query) =>
            filterSuggestionItems(
              [
                ...getDefaultReactSlashMenuItems(editor),
                {
                  title: '콜아웃',
                  aliases: ['callout', '안내'],
                  group: '문서',
                  onItemClick: () => {
                    insertOrUpdateBlockForSlashMenu(editor, {
                      type: 'callout',
                    });
                  },
                },
              ],
              query,
            )
          }
        />
      )}
    </BlockNoteView>
  );
}
