'use client';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import { ko } from '@blocknote/core/locales';
import type { BlockNoteEditor, PartialBlock } from '@blocknote/core';
import { useEffect, useRef, useState } from 'react';
import '@blocknote/shadcn/style.css';
import { legacyBlocks, blocksToBody, contentText } from './editorContent';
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
        heading: block.type === 'heading' ? contentText(block.content) : '',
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
  const source = JSON.stringify({ body, sections });
  const initialContent = sections?.flatMap((section) => section.blocks);
  const editor = useCreateBlockNote({
    dictionary: ko,
    initialContent: initialContent?.length
      ? initialContent
      : legacyBlocks(body),
    domAttributes: { editor: { 'aria-label': '문서 본문' } },
  });
  const lastValue = useRef(source);
  const applying = useRef(false);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (source === lastValue.current) return;
    const value = JSON.parse(source) as Pick<Doc, 'body' | 'sections'>;
    const blocks = value.sections?.flatMap((section) => section.blocks);
    applying.current = true;
    editor.replaceBlocks(
      editor.document,
      blocks?.length ? blocks : legacyBlocks(value.body),
    );
    applying.current = false;
    lastValue.current = source;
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
        editor.replaceBlocks(editor.document, legacyBlocks(text));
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
        editable={editable}
        onChange={() => {
          if (applying.current || !editable) return;
          const value = {
            body: blocksToBody(editor.document),
            sections: sectionsFor(editor),
          };
          if (onChange?.(value)) {
            lastValue.current = JSON.stringify(value);
            setSaveFailed(false);
            return;
          }
          const saved = JSON.parse(lastValue.current) as Pick<
            Doc,
            'body' | 'sections'
          >;
          const blocks = saved.sections?.flatMap((section) => section.blocks);
          applying.current = true;
          editor.transact((transaction) => {
            transaction.setMeta('addToHistory', false);
            editor.replaceBlocks(
              editor.document,
              blocks?.length ? blocks : legacyBlocks(saved.body),
            );
          });
          applying.current = false;
          setSaveFailed(true);
        }}
      />
      {saveFailed && (
        <p role="alert">
          본문을 저장하지 못해 마지막 저장 상태로 복원했어요. 저장 공간을 확인한
          뒤 다시 편집해 주세요.
        </p>
      )}
    </div>
  );
}
