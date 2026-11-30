import { emptyTable } from './define-templates';
import { developmentCatalog } from './development/catalog';
import { marketingCatalog } from './marketing/catalog';
import { meetingsCatalog } from './meetings/catalog';
import { peopleCatalog } from './people/catalog';
import { productCatalog } from './product/catalog';
import { projectsCatalog } from './projects/catalog';
import { strategyCatalog } from './strategy/catalog';
import { sectionColumns } from './layouts';
import { marketing } from './marketing';
import { meetings } from './meetings';
import { people } from './people';
import { development } from './development';
import { projects } from './projects';
import { product } from './product';
import { strategy } from './strategy';
import { type Template } from '../template';
const base = {
  scope: 'default',
  category: '보고',
  workspace_id: null,
  created_by: null,
  created_at: '2026-11-29T00:00:00Z',
  required_fields: ['title', 'period_start', 'period_end'],
} as const;
function section(
  id: string,
  heading: string,
  description: string,
  required: boolean,
  blockType = 'paragraph',
) {
  return {
    id,
    heading,
    description,
    required,
    initial_blocks: [{ type: blockType, content: [] }],
  };
}
const reports = [
  {
    ...base,
    required_fields: [...base.required_fields],
    id: 'weekly-work',
    name: '주간 업무 보고',
    description: '개발 주간의 진행 상황과 다음 계획을 공유합니다.',
    report_type: 'weeklyProgress',
    sections: [
      section(
        'progress',
        '이번 주 진행',
        '빌드와 마일스톤별 완료 사항을 적습니다.',
        true,
      ),
      section(
        'risks',
        '위험과 지원 요청',
        '일정에 영향을 주는 의존성과 지원 요청을 적습니다.',
        false,
      ),
      section(
        'plan',
        '다음 주 계획',
        '담당 업무의 다음 목표를 적습니다.',
        true,
        'checkListItem',
      ),
    ],
  },
  {
    ...base,
    required_fields: [...base.required_fields],
    id: 'update-results',
    name: '업데이트 성과 보고',
    description: '릴리스 전후 지표와 이용자 반응을 기록합니다.',
    report_type: 'performanceImprovement',
    sections: [
      section('release', '업데이트 개요', '버전과 변경 범위를 적습니다.', true),
      section(
        'metrics',
        '성과 지표',
        '기준값과 배포 후 측정값을 비교합니다.',
        true,
      ),
      section(
        'feedback',
        '이용자 반응',
        '주요 의견과 관찰 기간을 적습니다.',
        false,
      ),
      section(
        'actions',
        '후속 조치',
        '추가 검증과 개선 작업을 기록합니다.',
        false,
        'checkListItem',
      ),
    ],
  },
] satisfies [Template, Template];

export const defaultTemplates: Template[] = [
  ...reports,
  ...[
    ...marketing,
    ...meetings,
    ...people,
    ...development,
    ...projects,
    ...product,
    ...strategy,
  ].map((item) => ({
    ...base,
    id: item.id,
    name: item.name,
    category: item.category,
    description: item.headings.join(' · '),
    report_type: null,
    required_fields: [...base.required_fields],
    sections: item.headings.map((heading, i) => {
      const result = section(
        item.id + '-' + (i + 1),
        heading,
        heading,
        i === 0,
        i === item.headings.length - 1 ? 'checkListItem' : 'paragraph',
      );
      const columns = sectionColumns[item.id]?.[i];
      if (columns)
        return {
          ...result,
          initial_blocks: [emptyTable(columns)],
        };
      if (item.id === 'cloud-map' && i === 1)
        return {
          ...result,
          initial_blocks: [{ type: 'image', props: { url: '' } }],
        };
      return result;
    }),
  })),
  ...developmentCatalog,
  ...marketingCatalog,
  ...meetingsCatalog,
  ...peopleCatalog,
  ...productCatalog,
  ...projectsCatalog,
  ...strategyCatalog,
];
