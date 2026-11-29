import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button, Menu, menuFocusIndex, Tooltip, Badge, Dialog } from './UI';
import { Preview } from './Gallery';
import { defaultTemplates } from '@paperbird/schemas';
it('비활성 버튼과 접힌 메뉴 상태를 접근성 트리에 전달한다', () => {
  expect(
    renderToString(
      <Button variant="primary" disabled>
        만들기
      </Button>,
    ),
  ).toContain('disabled');
  expect(
    renderToString(<Menu label="계정" trigger="팀원" choices={[]} />),
  ).toContain('aria-expanded="false"');
  expect(renderToString(<Badge status="pending_review" />)).toContain(
    '검토대기',
  );
  expect(
    renderToString(
      <Dialog title="이동" close={() => {}}>
        상위 문서
      </Dialog>,
    ),
  ).toContain('aria-labelledby');
});
it('선택한 템플릿의 필수 섹션만 표시한다', () => {
  const t = defaultTemplates[0];
  const html = renderToString(<Preview t={t} />);
  for (const s of t.sections) expect(html).toContain(s.heading);
  expect(html.match(/>필수</g)).toHaveLength(
    t.sections.filter((s) => s.required).length,
  );
});

it('메뉴 방향키는 끝에서 순환하고 Home과 End는 양 끝으로 이동한다', () => {
  expect(menuFocusIndex('ArrowDown', 2, 3)).toBe(0);
  expect(menuFocusIndex('ArrowUp', 0, 3)).toBe(2);
  expect(menuFocusIndex('End', 0, 3)).toBe(2);
  expect(menuFocusIndex('Home', 2, 3)).toBe(0);
  expect(menuFocusIndex('End', 0, 0)).toBe(-1);
});
it('서식 버튼의 툴팁에 단축키를 표시한다', () => {
  expect(
    renderToString(
      <Tooltip label="굵게 (Ctrl+B)">
        <Button>굵게</Button>
      </Tooltip>,
    ),
  ).toContain('data-tip="굵게 (Ctrl+B)"');
});
