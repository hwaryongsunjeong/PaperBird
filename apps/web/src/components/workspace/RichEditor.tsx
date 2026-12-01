'use client';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import { ko } from '@blocknote/core/locales';
import type { BlockNoteEditor, PartialBlock } from '@blocknote/core';
import { useEffect, useRef, useState } from 'react';
import '@blocknote/shadcn/style.css';
import { legacyMarkdown } from './editorContent';
import type { Doc } from './useDocument';

export type EditorActions = {
  insert: (blocks: PartialBlock[]) => void;
  replace: (text: string) => void;
};
export type RichEditorProps = {
  body: string;
  sections?: Doc['sections'];
  editable?: boolean;
  onChange?: (change: Pick<Doc, 'body' | 'sections'>) => boolean;
  actionsRef?: React.RefObject<EditorActions | null>;
};
function sectionsFor(editor: BlockNoteEditor): NonNullable<Doc['sections']> {
  const sections: NonNullable<Doc['sections']> = [];
  for (const block of editor.document) {
    if (!sections.length || block.type === 'heading') {
      sections.push({
        heading:
          block.type === 'heading'
            ? editor
                .blocksToMarkdownLossy([block])
                .replace(/^#+\s*/, '')
                .trim()
            : '',
        blocks: [],
      });
    }
    sections[sections.length - 1].blocks.push(block);
  }
  return sections;
}
export default function RichEditor({
  body,
  sections,
  editable = false,
  onChange,
  actionsRef,
}: RichEditorProps) {
  const editor = useCreateBlockNote({ dictionary: ko });
  const [ready, setReady] = useState(false);
  const lastValue = useRef('');
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  const source = JSON.stringify({ body, sections });
  useEffect(() => {
    if (source === lastValue.current) return;
    const value = JSON.parse(source) as Pick<Doc, 'body' | 'sections'>;
    const initial = value.sections?.flatMap((s) => s.blocks);
    const blocks = initial?.length
      ? initial
      : editor.tryParseMarkdownToBlocks(legacyMarkdown(value.body));
    editor.replaceBlocks(
      editor.document,
      blocks.length ? blocks : [{ type: 'paragraph' }],
    );
    lastValue.current = source;
    setReady(true);
  }, [editor, source]);
  useEffect(() => {
    if (!actionsRef) return;
    actionsRef.current = {
      insert: (blocks) => {
        editor.insertBlocks(
          blocks,
          editor.getTextCursorPosition().block,
          'after',
        );
        editor.focus();
      },
      replace: (text) => {
        editor.replaceBlocks(
          editor.document,
          editor.tryParseMarkdownToBlocks(text),
        );
        editor.focus();
      },
    };
    return () => {
      actionsRef.current = null;
    };
  }, [editor, actionsRef]);
  return (
    <div className="paperbird-editor" aria-label="문서 본문">
      <BlockNoteView
        editor={editor}
        theme="light"
        editable={editable && ready}
        onChange={() => {
          if (!ready || !editable) return;
          const value = {
            body: editor.blocksToMarkdownLossy(),
            sections: sectionsFor(editor),
          };
          lastValue.current = JSON.stringify(value);
          change.current?.(value);
        }}
      />
    </div>
  );
}
