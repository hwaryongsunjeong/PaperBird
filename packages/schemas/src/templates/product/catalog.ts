import { defineTemplates } from '../define-templates';

export const productCatalog = defineTemplates('제품', [
  {
    id: 'ux-critique',
    name: '플레이 화면 검토',
    sections: [
      {
        heading: '게임 화면 요구',
      },
      {
        heading: '검토할 플레이 문제',
      },
      {
        heading: '플레이 성공 기준',
      },
      {
        heading: '시안 대조',
        columns: ['게임 화면', '사용 상황', '입력 조건'],
      },
      {
        heading: '프로토타입 검증',
        columns: ['시안', '확인한 점', '남은 질문'],
      },
      {
        heading: '테스트 일정',
        columns: ['검증일', '테스트 방식', '플레이어 그룹', '메모'],
      },
      {
        heading: '후속 작업',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'ux-decision',
    name: '게임 UX 결정 기록',
    sections: [
      {
        heading: '해결할 조작 문제',
      },
      {
        heading: '플레이 관찰 근거',
      },
      {
        heading: '입력 방식 가설',
      },
      {
        heading: '조작 대안',
        columns: ['비교 기준', '터치 방식', '패드 방식'],
      },
      {
        heading: '채택한 방식',
        columns: ['결론', '승인 상태', '다음 작업'],
      },
      {
        heading: '후속 작업',
        block: 'checkListItem',
      },
      {
        heading: '시안 원본',
      },
    ],
  },
  {
    id: 'ux-sprint',
    name: '게임 UX 검증 주간',
    sections: [
      {
        heading: '검증 주간 준비',
        block: 'checkListItem',
      },
      {
        heading: '플레이 목표',
      },
      {
        heading: '검증 전 자료',
      },
      {
        heading: '주간 일정',
        columns: ['날짜', '활동', '참여 직군'],
      },
      {
        heading: '문제 탐색',
      },
      {
        heading: '경험 지도',
      },
      {
        heading: '실험 설계',
      },
      {
        heading: '대안 스케치',
      },
      {
        heading: '플레이테스트 회고',
      },
    ],
  },
  {
    id: 'ui-system',
    name: '게임 UI 규격집',
    sections: [
      {
        heading: '화면 설계의 출발점',
      },
      {
        heading: '시각 규격',
        columns: ['게임 색상', '화면 역할', '명암 기준'],
      },
      {
        heading: '입력과 간격',
        columns: ['기기', '터치 영역', '간격'],
      },
      {
        heading: '아이콘 사용 원칙',
      },
      {
        heading: '게임 문구 편집',
        columns: ['화면 맥락', '표기 규칙', '피해야 할 표현'],
      },
      {
        heading: '수치와 시간 표기',
      },
      {
        heading: '구현 지침',
        columns: ['UI 요소', '키보드 동작', '패드 동작'],
      },
      {
        heading: '접근성 검수',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'ui-component',
    name: '게임 UI 요소 명세',
    sections: [
      {
        heading: '게임 화면에서 맡은 역할',
        columns: ['요소', '사용 장면', '상태'],
      },
      {
        heading: '구현 상세',
        columns: ['입력 방식', '상태 전이', '화면 반응'],
      },
      {
        heading: '추가 지침',
        columns: ['예외 상황', '접근성 대안', '검수 담당'],
      },
    ],
  },
  {
    id: 'play-signals',
    name: '플레이 경험 측정 설계',
    sections: [
      {
        heading: '개선할 플레이 경험',
        columns: ['대상 플레이어', '경험 목표', '테스트 구간'],
      },
      {
        heading: '행동 신호와 수집 지표',
        columns: ['경험 목표', '관찰 신호', '수집 이벤트', '판정 기준'],
      },
    ],
  },
  {
    id: 'game-experiment',
    name: '게임 실험 기록',
    sections: [
      {
        heading: '의사결정자용 요약',
      },
      {
        heading: '실험 설계',
      },
      {
        heading: '플레이 행동 가설',
      },
      {
        heading: '측정 기준',
        columns: ['지표', '기준값', '관찰 기간'],
      },
      {
        heading: '참여 조건',
      },
      {
        heading: '빌드 변형',
        columns: ['그룹', '변경한 규칙'],
      },
      {
        heading: '사전 점검',
        block: 'checkListItem',
      },
      {
        heading: '측정 결과',
        columns: ['그룹', '관찰값', '해석'],
      },
      {
        heading: '배운 점과 후속 실험',
      },
    ],
  },
  {
    id: 'feature-roadmap',
    name: '게임 기능 로드맵',
    sections: [
      {
        heading: '타이틀 팀의 역할',
      },
      {
        heading: '로드맵 적용 범위',
      },
      {
        heading: '시기별 기능 지도',
      },
      {
        heading: '첫 분기 계획',
        columns: ['기능', '플레이 가치', '의존성'],
      },
      {
        heading: '두 번째 분기 계획',
        columns: ['기능', '검증 기준', '출시 시점'],
      },
      {
        heading: '세 번째 분기 계획',
        columns: ['기능', '책임자', '예정 빌드'],
      },
      {
        heading: '마지막 분기 계획',
        columns: ['기능', '플랫폼', '공개 기준'],
      },
    ],
  },
  {
    id: 'game-requirements',
    name: '시스템 기능 정의서',
    sections: [
      {
        heading: '플레이 목표',
      },
      {
        heading: '요구 목록',
        columns: ['행동 시나리오', '규칙', '검수 기준'],
      },
      {
        heading: '화면 흐름',
      },
      {
        heading: '제외 범위',
      },
      {
        heading: '미결 항목',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'release-launch',
    name: '신규 게임 출시 실행안',
    sections: [
      {
        heading: '출시 목표와 대상',
      },
      {
        heading: '출시 일정',
        columns: ['단계', '지역', '책임자', '완료 기준'],
      },
      {
        heading: '출시 전 검수',
        block: 'checkListItem',
      },
      {
        heading: '출시 후 관찰',
      },
    ],
  },
  {
    id: 'ux-glossary',
    name: '게임 UI 용어 사전',
    sections: [
      {
        heading: '용어 적용 범위',
      },
      {
        heading: '용어 목록',
        columns: ['게임 용어', '의미', '화면 표기', '예외'],
      },
      {
        heading: '변경 제안',
      },
    ],
  },
]);
