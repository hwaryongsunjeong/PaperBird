'use client';
import {
  BlockNoteSchema,
  defaultBlockSpecs,
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu,
} from '@blocknote/core';
import { useEffect } from 'react';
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
import { vars as v } from '@/styles/theme.css';
import { calloutStyle } from './workspace.css';
const paperTheme = {
  fontFamily: v.font.body,
  colors: {
    editor: { text: v.color.paperText, background: v.color.paper },
    menu: { text: v.color.text, background: v.color.background },
    tooltip: { text: v.color.background, background: v.color.text },
    hovered: { text: v.color.text, background: v.color.surface },
    selected: { text: v.color.background, background: v.color.slate },
    disabled: { text: v.color.muted, background: v.color.surface },
    border: v.color.softLine,
    sideMenu: v.color.muted,
    shadow: v.color.softLine,
  },
};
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
export type FormatCommand =
  | 'left'
  | 'center'
  | 'right'
  | 'blue'
  | 'red'
  | 'default'
  | `table:${number}x${number}`
  | 'paragraph'
  | 'heading'
  | 'heading2'
  | 'heading3'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'bulletListItem'
  | 'numberedListItem'
  | 'checkListItem'
  | 'table'
  | 'image'
  | 'callout'
  | 'undo'
  | 'redo';
export type Format = (key: FormatCommand) => void;
export default function SectionEditor({
  content,
  editable,
  onChange,
  onActivate,
}: {
  content: Content;
  onActivate: (format: Format, focused: boolean) => void;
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
  function format(key: FormatCommand) {
    editor.focus();
    if (key === 'bold' || key === 'italic' || key === 'underline') {
      editor.toggleStyles({ [key]: true });
      return;
    }
    if (key === 'undo' || key === 'redo') {
      editor[key]();
      return;
    }
    const block = editor.getTextCursorPosition().block;
    if (key === 'heading' || key === 'heading2' || key === 'heading3') {
      editor.updateBlock(block, {
        type: 'heading',
        props: { level: key === 'heading' ? 1 : key === 'heading2' ? 2 : 3 },
      });
      return;
    }
    if (key === 'blue' || key === 'red' || key === 'default') {
      editor.addStyles({ textColor: key });
      return;
    }
    if (key === 'left' || key === 'right' || key === 'center') {
      if ('textAlignment' in block.props)
        editor.updateBlock(block, { props: { textAlignment: key } });
      return;
    }
    if (key === 'table' || key.startsWith('table:')) {
      const [rows, cols] =
        key === 'table' ? [2, 2] : key.slice(6).split('x').map(Number);
      editor.insertBlocks(
        [
          {
            type: 'table',
            content: {
              type: 'tableContent',
              rows: Array.from({ length: rows }, () => ({
                cells: Array.from({ length: cols }, () => ''),
              })),
            },
          },
        ],
        block,
        'after',
      );
      return;
    }
    if (key === 'image') {
      editor.insertBlocks([{ type: 'image' }], block, 'after');
      return;
    }
    if (
      key === 'paragraph' ||
      key === 'bulletListItem' ||
      key === 'numberedListItem' ||
      key === 'checkListItem' ||
      key === 'callout'
    )
      editor.updateBlock(block, { type: key });
  }
  useEffect(() => {
    onActivate(format, false);
  });
  return (
    <div onFocusCapture={() => onActivate(format, true)}>
      <BlockNoteView
        editor={editor}
        editable={editable}
        theme={paperTheme}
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
    </div>
  );
}
