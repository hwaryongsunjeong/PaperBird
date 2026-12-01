import { expect, it } from 'vitest';
import { blocksToBody, contentText, legacyBlocks } from './editorContent';
import { createDocument } from './useDocument';

it('기존 본문의 태그 모양 문자열과 주석을 텍스트 노드로 보존한다', () => {
  const body =
    '1. 배포 기록\n<build-id> v1 <draft>\n<!-- 검토 중 -->\n\n일반 & 문자와 **강조**';
  const blocks = legacyBlocks(body);
  const text = blocksToBody(blocks);
  for (const literal of [
    '<build-id>',
    '<draft>',
    '<!-- 검토 중 -->',
    '일반 & 문자와',
  ])
    expect(text).toContain(literal);
  expect(blocks[0].type).toBe('heading');
  expect(contentText(blocks.at(-1)?.content)).toBe('일반 & 문자와 강조');
});

it('기존 표의 텍스트와 빈 셀을 보존한다', () => {
  const blocks = legacyBlocks(
    '2. 결과\n항목 | 상태\n<build-id> | <!-- 검토 -->\n두 번째 |',
  );
  expect(blocks[1].type).toBe('table');
  expect(blocksToBody(blocks)).toContain('<build-id> | <!-- 검토 -->');
});

it('블록 시작 문서의 텍스트와 섹션은 같은 내용이다', () => {
  for (const block of ['체크리스트', '표', '펼치기']) {
    const doc = createDocument('demo', 'new', { block });
    expect(doc.body).toBe(
      blocksToBody(doc.sections!.flatMap((section) => section.blocks)),
    );
    expect(doc.body).not.toContain('이번 주 요약');
  }
});

it('확정 문서는 ID에 연결된 본문으로 열린다', () => {
  const doc = createDocument('block-puzzle', '서버 점검 결과 보고');
  expect(doc.status).toBe('확정');
  expect(doc.body).toContain('점검 이후 로딩 시간');
  expect(doc.body).not.toContain('이번 주 요약');
});
