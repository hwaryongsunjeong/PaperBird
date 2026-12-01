'use client';
import {
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from '@blocknote/react';
import {
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu,
} from '@blocknote/core/extensions';
import { BlockNoteView } from '@blocknote/shadcn';
import { ko } from '@blocknote/core/locales';
import { editorSchema, type EditorBlock as PartialBlock } from './editorSchema';
import { blocks, blockGroups } from './fixtures';
import { Blocks } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import '@blocknote/shadcn/style.css';
import { legacyBlocks, documentContent, blockContent } from './editorContent';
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
    schema: editorSchema,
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
    editor.transact((transaction) => {
      transaction.setMeta('addToHistory', false);
      editor.replaceBlocks(
        editor.document,
        blocks?.length ? blocks : legacyBlocks(value.body),
      );
    });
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
        slashMenu={false}
        onChange={() => {
          if (applying.current || !editable) return;
          const value = documentContent(editor.document);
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
      >
        {editable && (
          <SuggestionMenuController
            triggerCharacter="/"
            getItems={async (query) =>
              filterSuggestionItems(
                [
                  ...getDefaultReactSlashMenuItems(editor),
                  ...blocks.map((name, index) => ({
                    title: name,
                    subtext: `PaperBird ${blockGroups[index]} 블록`,
                    aliases: [name.replaceAll(' ', ''), blockGroups[index]],
                    group: 'PaperBird 블록',
                    icon: <Blocks size={18} />,
                    onItemClick: () => {
                      const [first, ...rest] = blockContent(name);
                      editor.transact(() => {
                        const inserted = insertOrUpdateBlockForSlashMenu(
                          editor,
                          first,
                        );
                        if (rest.length)
                          editor.insertBlocks(rest, inserted, 'after');
                      });
                    },
                  })),
                ],
                query,
              )
            }
          />
        )}
      </BlockNoteView>
      {saveFailed && (
        <p role="alert">
          본문을 저장하지 못해 마지막 저장 상태로 복원했어요. 저장 공간을 확인한
          뒤 다시 편집해 주세요.
        </p>
      )}
    </div>
  );
}
