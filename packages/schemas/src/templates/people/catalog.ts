import { defineTemplates } from '../define-templates';

export const peopleCatalog = defineTemplates('인사·운영', [
  {
    id: 'career-path',
    name: '개발자 역량 성장안',
    sections: [
      {
        heading: '보유 역량',
        columns: ['기술', '최근 적용 사례'],
      },
      {
        heading: '성장할 역량',
        columns: ['기술', '연습할 작업'],
      },
      {
        heading: '성장 목표',
        columns: ['도전 과제', '완료 기준', '실습 기회', '멘토', '점검일'],
      },
      {
        heading: '학습 자료',
      },
    ],
  },
  {
    id: 'confidential-build',
    name: '미공개 빌드 자료 취급 합의',
    sections: [
      {
        heading: '빌드 제공 스튜디오',
      },
      {
        heading: '자료를 받을 협력사',
      },
      {
        heading: '미공개 정보와 사용 범위',
      },
      {
        heading: '제공사 확인',
        columns: ['서명', '담당자', '확인일'],
      },
      {
        heading: '수신사 확인',
        columns: ['서명', '담당자', '확인일'],
      },
    ],
  },
  {
    id: 'work-with-me',
    name: '나의 협업 방식',
    sections: [
      {
        heading: '함께 만드는 게임',
      },
      {
        heading: '몰입하기 좋은 환경',
      },
      {
        heading: '리뷰를 주고받는 방법',
      },
      {
        heading: '연락 경로',
        columns: ['상황', '채널', '응답 시간'],
      },
    ],
  },
  {
    id: 'interview-notes',
    name: '개발 직군 면접 기록',
    sections: [
      {
        heading: '지원 직무와 제작 이력',
      },
      {
        heading: '질문별 기록',
        columns: ['질문', '관찰한 행동', '참여한 빌드'],
      },
      {
        heading: '역량 피드백',
        columns: ['평가 축', '근거', '평가자'],
      },
      {
        heading: '남은 질문',
        columns: ['확인할 내용', '담당 면접관'],
      },
    ],
  },
  {
    id: 'absence-cover',
    name: '개발자 부재 인수인계',
    sections: [
      {
        heading: '부재 중 이어갈 제작 업무',
        columns: ['작업', '진척', '위임 대상', '마감'],
      },
      {
        heading: '긴급 상황별 연락처',
        columns: ['문제 유형', '대행자', '연락 채널'],
      },
    ],
  },
  {
    id: 'away-notice',
    name: '팀 부재 공지',
    sections: [
      {
        heading: '부재 알림',
        columns: ['부재 기간', '맡은 빌드', '대신 연락할 사람', '복귀일'],
      },
    ],
  },
  {
    id: 'quarterly-coaching',
    name: '분기 성장 대화',
    sections: [
      {
        heading: '지난 분기의 제작 기여',
        columns: ['목표', '완료한 작업', '결과'],
      },
      {
        heading: '개발자와 리드의 메모',
      },
      {
        heading: '새 우선순위',
        columns: ['기술 과제', '예상 기여', '지원 요청'],
      },
      {
        heading: '피드백과 약속',
        columns: ['실행 항목', '담당자', '다음 면담일'],
      },
    ],
  },
  {
    id: 'coaching-plan',
    name: '업무 개선 지원안',
    sections: [
      {
        heading: '개선 면담 안내 초안',
      },
      {
        heading: '기대 역할과 현황',
        columns: ['업무 기준', '현재 사례', '원하는 변화'],
      },
      {
        heading: '지원 일정',
        columns: ['실천 항목', '리드 지원', '확인일', '판정 기준'],
      },
    ],
  },
  {
    id: 'annual-growth',
    name: '연간 제작 기여 평가',
    sections: [
      {
        heading: '개발자 연간 평가 카드',
        columns: [
          '평가 항목',
          '본인 평가',
          '리드 평가',
          '제작 사례',
          '다음 목표',
        ],
      },
    ],
  },
  {
    id: 'focus-week',
    name: '몰입 주간 설계',
    sections: [
      {
        heading: '참여 직군',
        columns: ['팀원', '맡은 빌드'],
      },
      {
        heading: '이번 주 제작 우선순위',
      },
      {
        heading: '시간 배치',
        columns: ['요일', '집중할 시간', '협업할 시간'],
      },
      {
        heading: '한 주 점검',
        columns: ['지킨 약속', '다음 조정'],
      },
    ],
  },
  {
    id: 'vendor-invoice',
    name: '외주 작업 대금 청구',
    sections: [
      {
        heading: '청구하는 제작사',
      },
      {
        heading: '정산할 발주사',
      },
      {
        heading: '외주 청구 명세',
        columns: ['작업물', '수량', '단가', '금액'],
      },
    ],
  },
  {
    id: 'offer-letter',
    name: '개발 직군 합류 제안',
    sections: [
      {
        heading: '제안 직무',
      },
      {
        heading: '역할과 근무 조건',
      },
      {
        heading: '보상과 합류 일정',
      },
      {
        heading: '회신 방법',
      },
    ],
  },
  {
    id: 'role-profile',
    name: '게임 개발 직무 소개',
    sections: [
      {
        heading: '직무의 제작 목표',
      },
      {
        heading: '주요 책임',
      },
      {
        heading: '필요 역량',
        columns: ['분야', '필수 경험', '우대 경험'],
      },
      {
        heading: '함께 일할 팀',
      },
    ],
  },
  {
    id: 'promotion-note',
    name: '승진 및 역할 변경 안내',
    sections: [
      {
        heading: '새 역할과 적용일',
      },
      {
        heading: '인정받은 기여',
      },
      {
        heading: '확대되는 책임',
      },
      {
        heading: '지원 사항',
      },
    ],
  },
  {
    id: 'studio-handbook',
    name: '개발 스튜디오 생활 안내',
    sections: [
      {
        heading: '스튜디오 소개',
      },
      {
        heading: '근무와 협업 원칙',
      },
      {
        heading: '업무 자료',
        columns: ['주제', '문의처', '관련 문서'],
      },
      {
        heading: '첫 주 확인',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'work-impact',
    name: '업무 변화 영향 점검',
    sections: [
      {
        heading: '예정된 제작 환경 변화',
      },
      {
        heading: '영향 기록',
        columns: ['대상 직군', '달라지는 점', '지원 요청'],
      },
      {
        heading: '적응 방안',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'hiring-flow',
    name: '제작 직군 채용 절차',
    sections: [
      {
        heading: '충원 목적과 승인',
      },
      {
        heading: '채용 단계',
        columns: ['단계', '담당', '진행 기준'],
      },
      {
        heading: '평가 방식',
      },
      {
        heading: '합류 준비',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'studio-trip',
    name: '게임 행사 출장 계획',
    sections: [
      {
        heading: '출장 목적과 참석자',
      },
      {
        heading: '방문 일정',
        columns: ['날짜', '장소', '미팅 대상'],
      },
      {
        heading: '비용 예상',
      },
      {
        heading: '출장 준비',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'team-hub',
    name: '개발팀 대문',
    sections: [
      {
        heading: '우리 팀이 맡은 게임',
      },
      {
        heading: '팀원과 역할',
        columns: ['직군', '담당 분야', '문의처'],
      },
      {
        heading: '자주 찾는 자료',
      },
      {
        heading: '이번 주 소식',
      },
    ],
  },
  {
    id: 'studio-bylaws',
    name: '스튜디오 운영 규정 초안',
    sections: [
      {
        heading: '적용 조직과 목적',
      },
      {
        heading: '의결 권한',
      },
      {
        heading: '회의와 의사록',
      },
      {
        heading: '규정 개정 절차',
      },
    ],
  },
]);
