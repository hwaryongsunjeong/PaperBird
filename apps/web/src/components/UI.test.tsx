import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Button, Menu, Badge, Dialog } from './UI';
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
