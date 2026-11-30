import { defineTemplates } from '../define-templates';

export const meetingsCatalog = defineTemplates('회의', [
  {
    id: 'team-agreement',
    name: '제작팀 협업 약속',
    sections: [
      {
        heading: '직군별 제작 습관',
        columns: ['직군', '몰입 시간', '리뷰 방식'],
      },
      {
        heading: '연락 규칙',
        columns: ['상황', '채널', '응답 시점'],
      },
      {
        heading: '회의 약속',
        columns: ['회의', '주기', '기록 담당'],
      },
      {
        heading: '차단 이슈 전달',
        columns: ['상황', '요청 대상', '처리 기준'],
      },
      {
        heading: '협업 방식 개선',
        columns: ['시도', '담당', '점검일'],
      },
    ],
  },
  {
    id: 'studio-connections',
    name: '직군 간 연결 찾기',
    sections: [
      {
        heading: '공유할 개발 자료 주소',
      },
      {
        heading: '자료를 찾기 쉬운 제목',
      },
      {
        heading: '관련 제작 주제',
      },
    ],
  },
  {
    id: 'ritual-review',
    name: '반복 회의 재설계',
    sections: [
      {
        heading: '리뷰 대상 반복 업무',
      },
      {
        heading: '반복 활동 점검표',
        columns: ['활동', '빈도', '비용', '효과'],
      },
      {
        heading: '팀 투표',
        columns: ['후보', '유지 의견', '개선 의견'],
      },
      {
        heading: '변경 약속',
        columns: ['담당', '새 방식', '시험 기간'],
      },
    ],
  },
  {
    id: 'feature-vote',
    name: '개발안 투표판',
    sections: [
      {
        heading: '결정할 질문',
      },
      {
        heading: '후보와 투표',
        columns: ['후보', '제안 이유', '득표', '의견'],
      },
      {
        heading: '선정 결과',
      },
    ],
  },
  {
    id: 'read-first',
    name: '문서 선독형 제작 회의',
    sections: [
      {
        heading: '결정할 안건',
      },
      {
        heading: '회의 전 읽을 자료',
      },
      {
        heading: '논점과 의견',
        columns: ['질문', '근거', '제안'],
      },
      {
        heading: '결정과 담당',
        block: 'checkListItem',
      },
    ],
  },
]);
