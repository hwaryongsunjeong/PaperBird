import { defineTemplates } from '../define-templates';

export const strategyCatalog = defineTemplates('계획·전략', [
  {
    id: 'market-rivals',
    name: '경쟁 타이틀 비교',
    sections: [
      {
        heading: '우리 타이틀의 강점',
      },
      {
        heading: '장르 이용층과 점유율',
        columns: ['경쟁작', '이용층', '추정 비중'],
      },
      {
        heading: '핵심 상품 비교',
        columns: ['타이틀', '플레이 루프', '가격 모델'],
      },
      {
        heading: '유입 채널 비교',
        columns: ['타이틀', '채널', '집행 방식'],
      },
      {
        heading: '기회와 위험',
        columns: ['내부 강점', '내부 약점', '시장 기회', '외부 위협'],
      },
    ],
  },
  {
    id: 'leads-health',
    name: '제작 리드 협업 점검',
    sections: [
      {
        heading: '리드 협업 온도표',
        columns: ['점검 축', '지난 회차', '이번 회차'],
      },
      {
        heading: '직군 균형과 공통 목표',
      },
      {
        heading: '의사결정 속도와 의존 관계',
      },
      {
        heading: '집중 개선 영역',
        columns: ['우선순위', '근거', '기대 변화'],
      },
      {
        heading: '담당별 조치',
        columns: ['리드', '실행할 일', '점검일'],
      },
    ],
  },
  {
    id: 'business-pulse',
    name: '타이틀 사업 현황',
    sections: [
      {
        heading: '타이틀 운영 요약',
      },
      {
        heading: '이번 기간의 성과와 손실',
      },
      {
        heading: '위험 및 공지',
      },
      {
        heading: '사업 수치',
        columns: ['게임', '기준값', '최근 값', '차이'],
      },
      {
        heading: '분기 목표별 실행',
        columns: ['목표', '진척', '다음 조치'],
      },
      {
        heading: '제작·운영 신호',
      },
      {
        heading: '이용자 관찰',
      },
      {
        heading: '마케팅과 경쟁 동향',
      },
    ],
  },
  {
    id: 'studio-proposal',
    name: '게임 사업 제안',
    sections: [
      {
        heading: '타이틀 제안 개요',
      },
      {
        heading: '장르 시장의 빈자리',
      },
      {
        heading: '게임 콘셉트와 차별점',
      },
      {
        heading: '제작 및 출시 계획',
      },
      {
        heading: '산출물과 비용',
        columns: ['빌드 단계', '납품물', '제안 금액'],
      },
    ],
  },
  {
    id: 'production-budget',
    name: '타이틀 제작비 요청',
    sections: [
      {
        heading: '예산 요청 목적',
      },
      {
        heading: '개발 범위와 가정',
      },
      {
        heading: '비용 산정',
        columns: ['비목', '수량', '단가', '예상액'],
      },
      {
        heading: '집행 일정',
      },
    ],
  },
  {
    id: 'studio-strategy',
    name: '스튜디오 중기 전략',
    sections: [
      {
        heading: '전략 요약',
      },
      {
        heading: '시장 환경과 플레이어층',
      },
      {
        heading: '타이틀의 승부처',
      },
      {
        heading: '다른 게임과 구별되는 경험',
      },
      {
        heading: '실행 일정',
        columns: ['전략 과제', '시점', '책임자'],
      },
      {
        heading: '이번에 제외할 일',
      },
      {
        heading: '위험과 대응',
        columns: ['위험', '신호', '대안'],
      },
      {
        heading: '추가로 풀 질문',
      },
    ],
  },
  {
    id: 'investor-tracker',
    name: '게임 투자 상담 대장',
    sections: [
      {
        heading: '조달 목표',
      },
      {
        heading: '투자 후보',
        columns: ['기관', '관심 장르', '논의 단계', '다음 연락'],
      },
      {
        heading: '미팅 후속 작업',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'annual-onepage',
    name: '스튜디오 연간 계획 한 장',
    sections: [
      {
        heading: '올해의 제작 방향',
      },
      {
        heading: '분기별 목표',
        columns: ['분기', '우선 타이틀', '출시 기준'],
      },
      {
        heading: '자원 배분',
      },
      {
        heading: '중간 점검',
      },
    ],
  },
]);
