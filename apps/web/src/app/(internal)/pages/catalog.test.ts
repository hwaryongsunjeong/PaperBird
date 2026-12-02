import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { pages, references } from './catalog';

it('현황판의 시안 링크는 등록된 화면의 실제 이미지로 연결된다', () => {
  const urls = new Set<string>(pages.map(([, , url]) => url));
  for (const [url, reference] of Object.entries(references)) {
    expect(urls.has(url)).toBe(true);
    const asset = new URL(
      '../../../../public/design-reference/' + reference + '.webp',
      import.meta.url,
    );
    expect(existsSync(asset), reference).toBe(true);
  }
});

it('팀이 별도로 제작하는 마케팅 초안을 현황판에서 제외한다', () => {
  const excluded = new Set(['/welcome', '/about', '/guide']);
  expect(pages.filter(([, , url]) => excluded.has(url))).toEqual([]);
  expect(
    Object.values(references).some((name) => name.startsWith('90-marketing-')),
  ).toBe(false);
});
