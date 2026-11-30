import { renderToStaticMarkup } from 'react-dom/server';
import { it, expect } from 'vitest';
import { defaultTemplates } from '@paperbird/schemas';
import { TemplatePage } from './TemplatePage';
import { Preview } from './Gallery';
import { SpaceList } from './SpaceList';
import { editorRailRight } from './DocumentView';
it('스페이스 목록에 검색 및 만들기와 선택할 팀 이름이 표시된다', () => {
  const html = renderToStaticMarkup(
    <SpaceList
      spaces={[
        {
          space_id: 'qa',
          workspace_id: 'w',
          key: 'QA',
          name: '빌드 검수',
          description: '',
          icon: 'code',
        },
      ]}
      selected="qa"
      open={() => {}}
      create={async () => {}}
    />,
  );
  for (const label of ['스페이스 필터', '스페이스 만들기', '빌드 검수'])
    expect(html).toContain(label);
});
it('템플릿 목록과 실제 열을 가진 문서 미리보기를 그린다', () => {
  const t = defaultTemplates.find((t) => t.id === 'one-on-one')!;
  expect(
    renderToStaticMarkup(
      <TemplatePage
        templates={[t]}
        favorites={[]}
        star={() => {}}
        busy={false}
        userId="u"
      />,
    ),
  ).toContain('MY 템플릿');
  const html = renderToStaticMarkup(<Preview t={t} />);
  expect(html).toContain('<table');
  expect(html).toContain('팀원');
});
it('패널과 화면 너비가 변하면 편집 도구는 본문 오른쪽 안에 머문다', () => {
  expect(editorRailRight(1440, 1040)).toBe(412);
  expect(editorRailRight(1024, 750)).toBe(286);
  expect(editorRailRight(1024, 1024)).toBe(12);
});
