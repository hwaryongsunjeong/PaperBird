import { placeLayer } from './FloatingLayer';
import { visibleTooltipAnchor } from './UI';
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

it.each([1024, 1280, 1440])(
  '뷰포트 %i에서 가장자리 메뉴를 뒤집고 상단 도구 설명을 아래에 배치한다',
  (width) => {
    const first = { left: 60, right: 92, top: 8, bottom: 40 };
    expect(placeLayer(first, 180, 100, width, 900)).toEqual({
      left: 60,
      top: 44,
    });
    expect(
      placeLayer(
        { ...first, left: width - 42, right: width - 10 },
        180,
        100,
        width,
        900,
      ).left,
    ).toBe(width - 190);
    expect(
      placeLayer(
        { left: 8, right: 40, top: 850, bottom: 880 },
        90,
        64,
        width,
        900,
      ).top,
    ).toBe(782);
  },
);
it('툴팁 지연 타이머가 이미 끝났어도 열린 메뉴에 툴팁을 겹치지 않는다', () => {
  expect(visibleTooltipAnchor('버튼', true)).toBeNull();
  expect(visibleTooltipAnchor('버튼', false)).toBe('버튼');
});
