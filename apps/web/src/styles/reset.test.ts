import { expect, it, vi } from 'vitest';
import { applyReset } from './resetRules';
it('기본 목록과 버튼 리셋은 BlockNote 안에 적용하지 않는다', () => {
  const emit = vi.fn();
  applyReset(emit);
  const rules = emit.mock.calls;
  expect(rules).toContainEqual([
    '*, *::before, *::after',
    { boxSizing: 'border-box' },
  ]);
  for (const selector of ['ul,ol', 'button', 'a']) {
    expect(
      rules.some(
        ([s]) =>
          s ===
          ':where(' +
            selector +
            '):not(:where(.bn-container, .bn-container *))',
      ),
    ).toBe(true);
  }
});
