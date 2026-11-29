import { renderToString } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { defaultTemplates, submissionMessage } from '@paperbird/schemas';
import { clampSidebar } from './Workspace';
import { DocumentTree, TemplateCard, MissingNotice } from './DocumentParts';
describe('문서 화면', () => {
  it('누락 항목이 있을 때 제출 안내를 보인다', () => {
    expect(renderToString(<MissingNotice fields={['제목']} />)).toContain(
      submissionMessage,
    );
    expect(renderToString(<MissingNotice fields={[]} />)).toBe('');
  });
  it('카드에 템플릿 이름과 범주가 있다', () => {
    const t = defaultTemplates[0];
    const html = renderToString(
      <TemplateCard template={t} onSelect={() => {}} />,
    );
    expect(html).toContain(t.name);
    expect(html).toContain(t.category);
  });
  it('부모 아래에 자식을 렌더링한다', () => {
    const base = { authors: ['a'], created_at: '', updated_at: '' };
    const html = renderToString(
      <DocumentTree
        items={[
          { ...base, document_id: 'p', parent_id: null, title: '부모' },
          { ...base, document_id: 'c', parent_id: 'p', title: '자식' },
        ]}
        userId="a"
        move={() => {}}
        child={() => {}}
        more={() => {}}
        open={() => {}}
      />,
    );
    expect(html).toContain('draggable="true"');
    expect(html).toContain('하위 문서 추가');
    expect(html).toContain('문서 더보기');
    expect(html).toContain('aria-expanded="true"');
    expect(html.indexOf('부모')).toBeLessThan(html.indexOf('자식'));
    expect(html.match(/<ul/g)).toHaveLength(2);
  });
});

it('사이드바의 최소·최대 너비를 제한한다', () => {
  expect([100, 320, 640].map(clampSidebar)).toEqual([200, 320, 500]);
});
