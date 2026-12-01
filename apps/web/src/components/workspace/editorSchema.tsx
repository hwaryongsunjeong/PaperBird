import { BlockNoteSchema } from '@blocknote/core';
import { createReactBlockSpec } from '@blocknote/react';
import { CircleCheck, FileText, Info, TriangleAlert } from 'lucide-react';

const panelTones = {
  info: { name: '정보 패널', icon: Info },
  note: { name: '노트 패널', icon: FileText },
  success: { name: '성공 패널', icon: CircleCheck },
  warning: { name: '경고 패널', icon: TriangleAlert },
};
const panel = createReactBlockSpec(
  {
    type: 'pbPanel',
    content: 'none',
    layoutOnly: true,
    propSchema: {
      tone: { default: 'info', values: ['info', 'note', 'success', 'warning'] },
    },
  },
  {
    renderFrame: ({ block, slotRef }) => {
      const { icon: Icon } = panelTones[block.props.tone];
      return (
        <div className="pb-editor-panel" data-tone={block.props.tone}>
          <span contentEditable={false}>
            <Icon size={18} aria-hidden />
          </span>
          <div ref={slotRef} />
        </div>
      );
    },
  },
);
const column = createReactBlockSpec(
  {
    type: 'pbColumn',
    content: 'none',
    layoutOnly: true,
    placeable: 'namedOnly',
    propSchema: {},
  },
  {
    renderFrame: ({ slotRef }) => (
      <div className="pb-editor-column" ref={slotRef} />
    ),
  },
);
const columns = createReactBlockSpec(
  {
    type: 'pbColumns',
    content: 'none',
    layoutOnly: true,
    propSchema: {},
    children: { allow: ['pbColumn'], min: 2, dissolve: false },
  },
  {
    renderFrame: ({ slotRef }) => (
      <div className="pb-editor-columns" ref={slotRef} />
    ),
  },
);
const decision = createReactBlockSpec(
  { type: 'pbDecision', content: 'inline', propSchema: {} },
  {
    render: ({ contentRef }) => (
      <div className="pb-editor-decision">
        <span contentEditable={false}>결정</span>
        <div ref={contentRef} />
      </div>
    ),
  },
);
const status = createReactBlockSpec(
  {
    type: 'pbStatus',
    content: 'none',
    propSchema: {
      value: {
        default: '진행 중',
        values: ['진행 중', '검토대기', '완료', '반려'],
      },
    },
  },
  {
    render: ({ block, editor }) => (
      <span
        className="pb-editor-status"
        data-status={block.props.value}
        contentEditable={false}
      >
        {editor.isEditable ? (
          <select
            aria-label="상태 라벨"
            value={block.props.value}
            onChange={(e) =>
              editor.updateBlock(block, {
                props: { value: e.target.value as typeof block.props.value },
              })
            }
          >
            {['진행 중', '검토대기', '완료', '반려'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        ) : (
          block.props.value
        )}
      </span>
    ),
  },
);

export const editorSchema = BlockNoteSchema.create().extend({
  blockSpecs: {
    pbPanel: panel(),
    pbColumns: columns(),
    pbColumn: column(),
    pbDecision: decision(),
    pbStatus: status(),
  },
});
export type EditorBlock = typeof editorSchema.PartialBlock;
