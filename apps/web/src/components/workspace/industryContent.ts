import { findIndustryTemplate } from './industryTemplates';
import type { EditorBlock } from './editorSchema';

export function industryContent(value: string): EditorBlock[] | undefined {
  const item = findIndustryTemplate(value);
  if (!item) return;
  const heading = (text: string): EditorBlock => ({
    type: 'heading',
    props: { level: 2 },
    content: text,
  });
  const paragraph = (text: string): EditorBlock => ({
    type: 'paragraph',
    content: text,
  });
  const table: EditorBlock = {
    type: 'table',
    content: {
      type: 'tableContent',
      rows: [
        { cells: item.columns },
        { cells: item.columns.map((column) => `${column} 입력`) },
        { cells: item.columns.map(() => '') },
      ],
    },
  };
  const blocks: EditorBlock[] = [
    {
      type: 'pbPanel',
      props: { tone: 'info' },
      children: [paragraph(item.description)],
    },
    {
      type: 'table',
      content: {
        type: 'tableContent',
        rows: [
          { cells: ['문서 정보', '내용'] },
          { cells: ['담당자', '담당자를 입력하세요'] },
          { cells: ['대상·기간', '대상 프로젝트와 기간을 입력하세요'] },
          { cells: ['검토 기준', '검토자와 완료 기준을 입력하세요'] },
        ],
      },
    },
  ];
  item.previewSections.forEach((section, index) => {
    blocks.push(heading(`${index + 1}. ${section}`));
    if (index === 0) blocks.push(paragraph(item.description));
    else if (index === 1) blocks.push(table);
    else if (item.layout === 'canvas' && index === 2)
      blocks.push({
        type: 'pbColumns',
        children: [
          {
            type: 'pbColumn',
            children: [
              paragraph('관찰한 사실·근거'),
              paragraph('자료 링크와 실제 관찰을 기록하세요.'),
            ],
          },
          {
            type: 'pbColumn',
            children: [
              paragraph('제안·가설'),
              paragraph('근거에서 도출한 가설과 검증 방법을 기록하세요.'),
            ],
          },
        ],
      });
    else if (index === item.previewSections.length - 1)
      blocks.push(
        {
          type: 'checkListItem',
          props: { checked: false },
          content: `${section}의 담당자와 기한 정하기`,
        },
        {
          type: 'checkListItem',
          props: { checked: false },
          content: '관련 자료를 연결하고 검토자에게 공유하기',
        },
      );
    else
      blocks.push(
        paragraph(
          `${section}에 필요한 근거, 적용 범위와 미결 사항을 기록하세요.`,
        ),
      );
  });
  return blocks;
}
