import { defineTemplates } from '../define-templates';

export const projectsCatalog = defineTemplates('프로젝트 관리', [
  {
    id: 'production-index',
    name: '타이틀 제작 문서 색인',
    sections: [
      {
        heading: '플레이어가 겪는 문제',
      },
      {
        heading: '빌드 목표와 대상 이용자',
      },
      {
        heading: '지원할 행동',
      },
      {
        heading: '제작 배경과 제약',
      },
      {
        heading: '탐색 결과와 결정',
        columns: ['시안', '검토 근거', '채택 여부'],
      },
      {
        heading: '릴리스 범위',
      },
      {
        heading: '추적할 플레이 지표',
      },
      {
        heading: '다음 제작 자료',
      },
    ],
  },
  {
    id: 'premortem',
    name: '출시 전 실패 가정 점검',
    sections: [
      {
        heading: '착수 전 준비',
        block: 'checkListItem',
      },
      {
        heading: '출시 실패를 가정한 회의',
      },
      {
        heading: '실패 시나리오와 대응 시나리오',
      },
      {
        heading: '상호 검토와 투표',
        columns: ['실패 원인', '영향', '득표'],
      },
      {
        heading: '예방 작업 계획',
        columns: ['작업', '담당', '목표일'],
      },
      {
        heading: '합의 재확인',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'partner-actions',
    name: '퍼블리셔 공동 실행안',
    sections: [
      {
        heading: '공동 출시 목적',
      },
      {
        heading: '양측 연락망',
        columns: ['소속', '역할', '담당자'],
      },
      {
        heading: '성공 판정',
        columns: ['목표', '지표', '승인 주체'],
      },
      {
        heading: '마일스톤 추적',
        columns: ['단계', '스튜디오 담당', '파트너 담당', '마감일'],
      },
      {
        heading: '함께 쓰는 자료',
        columns: ['자료', '소유자', '용도'],
      },
    ],
  },
  {
    id: 'ownership-map',
    name: '제작 역할 지도',
    sections: [
      {
        heading: '함께 만들 산출물',
      },
      {
        heading: '역할의 기대 범위',
        columns: ['직군', '직접 맡을 일', '도움 줄 일'],
      },
      {
        heading: '책임 경계',
        columns: ['산출물', '승인 직군', '협의 대상'],
      },
      {
        heading: '겹치는 역할 합의',
        columns: ['쟁점', '조정안', '재확인일'],
      },
    ],
  },
  {
    id: 'stakeholder-updates',
    name: '제작 관계자 소통안',
    sections: [
      {
        heading: '관계자 지도',
        columns: ['직군', '결정 권한', '필요한 정보'],
      },
      {
        heading: '소통 일정',
        columns: ['대상', '주기', '채널', '담당'],
      },
      {
        heading: '진행 중인 공유 작업',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'workload-plan',
    name: '직군별 제작 부하 배분',
    sections: [
      {
        heading: '개발자별 시간 배분',
        columns: ['직군', '주간 가용 시간', '예약 업무'],
      },
      {
        heading: '타이틀별 팀 여력',
        columns: ['프로젝트', '필요 공수', '배정 공수', '부족분'],
      },
    ],
  },
  {
    id: 'activity-summary',
    name: '작업 수행 결과서',
    sections: [
      {
        heading: '요청된 작업',
      },
      {
        heading: '실행 기록',
        columns: ['작업', '산출물', '검증 결과'],
      },
      {
        heading: '남은 제약',
      },
      {
        heading: '인계할 일',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'transition',
    name: '운영 이관 계획',
    sections: [
      {
        heading: '후임 제작자에게',
      },
      {
        heading: '정기 제작 업무',
        columns: ['업무', '주기', '절차'],
      },
      {
        heading: '진행 프로젝트',
        columns: ['빌드', '현재 상태', '다음 작업'],
      },
      {
        heading: '문의할 담당자',
        columns: ['주제', '담당자', '연락 방법'],
      },
      {
        heading: '인계 자료',
      },
    ],
  },
  {
    id: 'dependency-map',
    name: '제작 의존 관계도',
    sections: [
      {
        heading: '마일스톤 경계',
      },
      {
        heading: '직군 간 연결',
        columns: ['선행 산출물', '후속 작업', '필요 날짜'],
      },
      {
        heading: '병목과 대안',
      },
    ],
  },
  {
    id: 'team-delivery',
    name: '제작팀 수행 보고',
    sections: [
      {
        heading: '팀 목표와 기간',
      },
      {
        heading: '담당별 결과',
        columns: ['직군', '산출물', '진척', '근거'],
      },
      {
        heading: '지원 필요 사항',
      },
      {
        heading: '다음 빌드 준비',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'team-charter',
    name: '제작팀 소개 포스터',
    sections: [
      {
        heading: '팀의 존재 이유',
      },
      {
        heading: '제작 범위',
      },
      {
        heading: '핵심 구성원',
        columns: ['역할', '책임', '연락 채널'],
      },
      {
        heading: '협업 약속',
      },
    ],
  },
  {
    id: 'production-plan',
    name: '타이틀 제작 계획',
    sections: [
      {
        heading: '제작 목표',
      },
      {
        heading: '단계별 일정',
        columns: ['단계', '산출물', '마감', '책임자'],
      },
      {
        heading: '예산과 인력',
      },
      {
        heading: '주요 위험',
      },
    ],
  },
  {
    id: 'milestone-status',
    name: '제작 진행 신호등',
    sections: [
      {
        heading: '현재 마일스톤',
      },
      {
        heading: '진척 지표',
        columns: ['영역', '상태', '근거', '대응'],
      },
      {
        heading: '차단 이슈',
      },
      {
        heading: '다음 상태 점검',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'kickoff',
    name: '제작 착수 기록',
    sections: [
      {
        heading: '제작 배경과 목표',
      },
      {
        heading: '핵심 직군',
        columns: ['역할', '책임', '참여 시점'],
      },
      {
        heading: '착수 안건',
      },
      {
        heading: '첫 빌드 준비',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'project-delivery',
    name: '프로젝트 납품 결과',
    sections: [
      {
        heading: '계약 또는 목표 범위',
      },
      {
        heading: '납품 대조표',
        columns: ['요구 항목', '제작 결과', '검수 근거'],
      },
      {
        heading: '범위 변경',
      },
      {
        heading: '인수 확인',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'crew-health',
    name: '프로젝트 팀 협업 진단',
    sections: [
      {
        heading: '이번 점검 범위',
      },
      {
        heading: '협업 신호',
        columns: ['진단 항목', '상태', '관찰 사례'],
      },
      {
        heading: '개선 실험',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'game-poster',
    name: '게임 기획 한눈에 보기',
    sections: [
      {
        heading: '플레이어 문제',
      },
      {
        heading: '제안하는 경험',
      },
      {
        heading: '검증 방법',
      },
      {
        heading: '성공 판단',
      },
      {
        heading: '결정 기록',
      },
    ],
  },
  {
    id: 'week-wrap',
    name: '주간 제작 마감 기록',
    sections: [
      {
        heading: '이번 주 빌드 결과',
      },
      {
        heading: '남은 이슈',
        columns: ['항목', '영향', '다음 담당'],
      },
      {
        heading: '다음 주 첫 작업',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'tasks',
    name: '빌드 할 일 목록',
    sections: [
      {
        heading: '이번 빌드의 목적',
      },
      {
        heading: '지금 처리할 작업',
        block: 'checkListItem',
      },
      {
        heading: '다음 차수로 넘길 작업',
        block: 'checkListItem',
      },
    ],
  },
]);
