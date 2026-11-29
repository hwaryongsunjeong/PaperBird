import { describe, expect, it } from 'vitest';
import {
  getSubmissionReadiness,
  defaultTemplates,
  templateSchema,
} from './index';
describe('제출 조건', () => {
  const template = defaultTemplates[0];
  const draft = {
    title: '  ',
    period_start: null,
    period_end: null,
    sections: [],
  };
  it('비어 있는 문서 필드와 필수 섹션을 모두 반환한다', () => {
    expect(getSubmissionReadiness(draft, template)).toEqual({
      canSubmit: false,
      missingFields: template.requiredFields,
      missingSections: template.sections
        .filter((s) => s.required)
        .map((s) => s.id),
    });
  });
  it('텍스트가 없는 편집기 기본 블록과 빈 표를 비어 있는 것으로 취급한다', () => {
    const sections = template.sections.map((s) => ({
      section_id: s.id,
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '  ', styles: {} }],
        },
        {
          type: 'table',
          content: { type: 'tableContent', rows: [{ cells: [[]] }] },
        },
      ],
    }));
    expect(
      getSubmissionReadiness({ ...draft, sections }, template).missingSections
        .length,
    ).toBeGreaterThan(0);
  });
  it('기간과 제목, 필수 섹션에 이미지 또는 표 데이터가 있으면 제출할 수 있다', () => {
    const sections = template.sections
      .filter((s) => s.required)
      .map((s, i) => ({
        section_id: s.id,
        content:
          i % 2
            ? [{ type: 'image', props: { url: '/image.png' } }]
            : [
                {
                  type: 'table',
                  content: {
                    type: 'tableContent',
                    rows: [{ cells: [[{ type: 'text', text: '24' }]] }],
                  },
                },
              ],
      }));
    expect(
      getSubmissionReadiness(
        {
          title: '주간',
          period_start: '2026-11-23',
          period_end: '2026-11-29',
          sections,
        },
        template,
      ).canSubmit,
    ).toBe(true);
  });
  it('기본 템플릿을 파싱한다', () => {
    for (const t of defaultTemplates)
      expect(templateSchema.safeParse(t).success).toBe(true);
  });
});
