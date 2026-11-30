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
    required_fields: template.required_fields,
    required_section_ids: template.sections
      .filter((s) => s.required)
      .map((s) => s.id),
    period_start: null,
    period_end: null,
    sections: [],
  };
  it('비어 있는 문서 필드와 필수 섹션을 모두 반환한다', () => {
    expect(getSubmissionReadiness(draft)).toEqual({
      canSubmit: false,
      reasons: [],
      missingFields: template.required_fields,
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
      getSubmissionReadiness({ ...draft, sections }).missingSections.length,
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
      getSubmissionReadiness({
        ...draft,
        title: '주간',
        period_start: '2026-11-23',
        period_end: '2026-11-29',
        sections,
      }).canSubmit,
    ).toBe(true);
  });
  it('기간 역전을 거부한다', () => {
    expect(
      getSubmissionReadiness({
        ...draft,
        period_start: '2026-12-01',
        period_end: '2026-11-30',
      }).reasons,
    ).toEqual(['period_reversed']);
  });
  it('기본 템플릿을 파싱한다', () => {
    for (const t of defaultTemplates)
      expect(templateSchema.safeParse(t).success).toBe(true);
  });
});
it('카탈로그의 템플릿 및 각 섹션 식별자가 고유하다', () => {
  expect(new Set(defaultTemplates.map((t) => t.id)).size).toBe(
    defaultTemplates.length,
  );
  for (const t of defaultTemplates) {
    expect(new Set(t.sections.map((s) => s.id)).size).toBe(t.sections.length);
    expect(templateSchema.parse(t)).toEqual(t);
  }
});
it('보고 범주와 비보고 범주의 보고 유형을 제한한다', () => {
  const report = defaultTemplates[0],
    meeting = defaultTemplates.find((t) => t.id === 'one-on-one')!;
  expect(
    templateSchema.safeParse({ ...report, report_type: 'playerFeedback' })
      .success,
  ).toBe(false);
  expect(
    templateSchema.safeParse({ ...meeting, report_type: report.report_type })
      .success,
  ).toBe(false);
  expect(
    templateSchema.safeParse({ ...report, report_type: null }).success,
  ).toBe(false);
});
it('표의 열 이름만 있는 면담 문서는 필수 섹션을 채워야 한다', () => {
  const t = defaultTemplates.find((t) => t.id === 'one-on-one')!;
  expect(
    getSubmissionReadiness({
      title: '면담',
      period_start: '2026-11-01',
      period_end: '2026-11-01',
      required_fields: t.required_fields,
      required_section_ids: [t.sections[0].id],
      sections: t.sections.map((s) => ({
        section_id: s.id,
        content: s.initial_blocks,
      })),
    }).missingSections,
  ).toEqual([t.sections[0].id]);
});

it('기본 카탈로그의 각 양식은 비어 있는 필수 섹션으로 시작한다', () => {
  expect(defaultTemplates).toHaveLength(145);
  for (const template of defaultTemplates) {
    expect(
      template.sections.some((section) => section.required),
      template.id,
    ).toBe(true);
    const missing = getSubmissionReadiness({
      title: '신규 제작 문서',
      period_start: '2026-11-23',
      period_end: '2026-11-29',
      required_fields: template.required_fields,
      required_section_ids: template.sections
        .filter((s) => s.required)
        .map((s) => s.id),
      sections: template.sections.map((s) => ({
        section_id: s.id,
        content: s.initial_blocks,
      })),
    });
    expect(missing.missingSections, template.id).toEqual(
      template.sections.filter((s) => s.required).map((s) => s.id),
    );
  }
});
