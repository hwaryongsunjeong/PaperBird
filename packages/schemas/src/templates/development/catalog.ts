import { defineTemplates } from '../define-templates';

export const developmentCatalog = defineTemplates('개발', [
  {
    id: 'troubleshooting',
    name: '빌드 문제 진단서',
    sections: [
      {
        heading: '빌드에서 보이는 증상',
      },
      {
        heading: '복구 순서',
        block: 'checkListItem',
      },
      {
        heading: '연관 결함과 참고 기록',
      },
      {
        heading: '찾기용 빌드 태그',
      },
    ],
  },
  {
    id: 'build-howto',
    name: '게임 제작 도구 사용법',
    sections: [
      {
        heading: '제작 도구 작업 단계',
        block: 'checkListItem',
      },
      {
        heading: '다른 플랫폼용 작업법',
      },
      {
        heading: '도구 버전과 검색 태그',
      },
    ],
  },
  {
    id: 'ops-health',
    name: '라이브 운영팀 점검',
    sections: [
      {
        heading: '라이브 서비스 점검표',
        columns: ['진단 축', '지난 상태', '현재 상태'],
      },
      {
        heading: '운영 리드와 교대 균형',
      },
      {
        heading: '이용자 대응 및 서비스 수준',
      },
      {
        heading: '도구와 협력사 연계',
      },
      {
        heading: '개선 우선순위',
        columns: ['운영 신호', '근거', '우선도'],
      },
      {
        heading: '다음 회차 작업',
        columns: ['책임자', '조치', '점검일'],
      },
    ],
  },
  {
    id: 'architecture-review',
    name: '게임 시스템 설계 심의',
    sections: [
      {
        heading: '검토할 게임 시스템',
      },
      {
        heading: '구성상 해결할 문제',
        columns: ['기술 제약', '영향', '검토 필요성'],
      },
      {
        heading: '영향 받는 직군',
        columns: ['조직', '관심사', '승인자'],
      },
      {
        heading: '품질 속성',
        columns: ['지연 구간', '허용 수치', '부하 조건'],
      },
      {
        heading: '검증 목표',
        columns: ['목표치', '측정 방법'],
      },
      {
        heading: '후속 검토',
        columns: ['담당자', '확인할 빌드', '기한'],
      },
    ],
  },
  {
    id: 'root-cause-five',
    name: '재발 원인 추적',
    sections: [
      {
        heading: '조사 범위와 담당자',
      },
      {
        heading: '결함 증상',
        columns: ['빌드', '재현 조건', '이용자 영향'],
      },
      {
        heading: '원인 사슬',
        columns: ['단계', '왜 발생했나', '검증 근거'],
      },
      {
        heading: '예방 대책',
        columns: ['작업', '담당', '검증 기한'],
      },
    ],
  },
  {
    id: 'outage-learning',
    name: '서비스 중단 사후 분석',
    sections: [
      {
        heading: '장애 복기 요약',
      },
      {
        heading: '이용자가 겪은 문제',
      },
      {
        heading: '탐지와 대응',
      },
      {
        heading: '복구 과정',
      },
      {
        heading: '장애 진행표',
        columns: ['시각', '신호', '결정'],
      },
      {
        heading: '원인 사슬',
      },
      {
        heading: '유사 장애와 미처리 결함',
      },
      {
        heading: '재발 방지',
        columns: ['작업', '담당', '검증 기한'],
      },
    ],
  },
  {
    id: 'outage-comms',
    name: '게임 장애 공지 계획',
    sections: [
      {
        heading: '장애 심각도',
        columns: ['단계', '이용자 영향', '선언 기준'],
      },
      {
        heading: '대응 역할',
        columns: ['역할', '담당', '결정 권한'],
      },
      {
        heading: '상황 전파 채널',
        columns: ['대상', '채널', '업데이트 간격'],
      },
      {
        heading: '단계별 공지',
        columns: ['상황', '필수 정보', '승인자'],
      },
      {
        heading: '서비스 공지 원칙',
      },
    ],
  },
  {
    id: 'asset-register',
    name: '빌드 자료 목록',
    sections: [
      {
        heading: '대상 빌드',
      },
      {
        heading: '파일 대장',
        columns: ['파일', '버전', '용도', '관리자'],
      },
      {
        heading: '교체 이력',
      },
    ],
  },
  {
    id: 'editor-walkthrough',
    name: '제작 문서 편집 연습',
    sections: [
      {
        heading: '테스트 문서 시작',
      },
      {
        heading: '게임 화면 설명',
      },
      {
        heading: '표 연습',
        columns: ['장면', '설명', '담당자'],
      },
      {
        heading: '검토할 일',
        block: 'checkListItem',
      },
      {
        heading: '문서 공유 연습',
      },
    ],
  },
]);
