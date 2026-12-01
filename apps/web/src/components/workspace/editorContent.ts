import type { PartialBlock } from '@blocknote/core';
import { blocks, blockSamples, defaultBody } from './fixtures';

export function blockContent(name: string): PartialBlock[] {
  const text = blockSamples[blocks.indexOf(name)] || name;
  switch (name) {
    case '체크리스트':
      return [
        {
          type: 'checkListItem',
          content: '점검 공지 초안',
          props: { checked: true },
        },
        { type: 'checkListItem', content: 'QA 2차 확인' },
      ];
    case '표':
    case '2단 레이아웃':
      return [
        {
          type: 'table',
          content: {
            type: 'tableContent',
            rows:
              name === '표'
                ? [{ cells: ['항목', '담당', '상태'] }, { cells: ['', '', ''] }]
                : [{ cells: ['문제 상황', '개선 결과'] }],
          },
        },
      ];
    case '인용':
      return [{ type: 'quote', content: text }];
    case '코드 블록':
      return [{ type: 'codeBlock', content: text }];
    case '펼치기':
      return [
        {
          type: 'toggleListItem',
          content: '상세 로그 보기',
          children: [{ type: 'paragraph', content: '로그 내용을 입력하세요.' }],
        },
      ];
    default: {
      const backgrounds: Record<string, string> = {
        '정보 패널': 'blue',
        '노트 패널': 'gray',
        '성공 패널': 'green',
        '경고 패널': 'yellow',
        '상태 라벨': 'purple',
        '결정 사항': 'green',
      };
      return [
        {
          type: 'paragraph',
          content: text,
          props: { backgroundColor: backgrounds[name] || 'default' },
        },
      ];
    }
  }
}

export function templateContent(name: string) {
  const headings: Record<string, string[]> = {
    '일간 보고': ['오늘 진행한 일', '이슈와 지원 요청', '내일 계획'],
    '성과 보고': ['목표', '주요 성과', '지표와 근거', '다음 계획'],
    '개선 보고': ['문제 상황', '원인 분석', '개선안', '검증 결과'],
    회의록: ['회의 정보', '안건', '논의 내용', '결정 사항', '후속 작업'],
    회고: ['잘된 점', '아쉬운 점', '배운 점', '다음 실행 항목'],
    '장애 대응 보고': [
      '장애 요약',
      '영향 범위',
      '대응 경과',
      '원인',
      '재발 방지',
    ],
    '업데이트 일정': ['목표', '변경 사항', '일정', '담당자', '위험 요소'],
    '유저 반응 모니터링': [
      '분석 기간',
      '주요 지표',
      '긍정 반응',
      '부정 반응',
      '대응 계획',
    ],
  };
  if (name === '주간 보고') return defaultBody;
  return (headings[name] || ['개요', '본문'])
    .map((h) => '## ' + h + '\n\n내용을 입력하세요.')
    .join('\n\n');
}

export function legacyMarkdown(body: string) {
  return body
    .split(/\n\s*\n/)
    .map((part) => {
      const [heading, ...lines] = part.split('\n');
      const title = /^\d+\./.test(heading) ? '## ' + heading : heading;
      if (lines.length > 1 && lines.every((line) => line.includes('|'))) {
        const cells = lines[0].split('|');
        return (
          title +
          '\n\n' +
          [lines[0], cells.map(() => '---').join('|'), ...lines.slice(1)].join(
            '\n',
          )
        );
      }
      return [title, ...lines].join('\n\n');
    })
    .join('\n\n');
}
