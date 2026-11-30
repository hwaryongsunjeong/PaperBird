import { defineTemplates } from '../define-templates';

export const marketingCatalog = defineTemplates('마케팅', [
  {
    id: 'stream-event',
    name: '온라인 쇼케이스 운영안',
    sections: [
      {
        heading: '방송 목적과 시청자',
      },
      {
        heading: '방송 순서',
        columns: ['시각', '코너', '진행자'],
      },
      {
        heading: '제작 일정',
        columns: ['마일스톤', '검수일', '담당자'],
      },
      {
        heading: '송출 마감',
        columns: ['준비물', '마감 시각', '상태'],
      },
      {
        heading: '송출 전 점검',
        block: 'checkListItem',
      },
      {
        heading: '송출 자료',
      },
      {
        heading: '운영 연락망',
        columns: ['역할', '채널'],
      },
    ],
  },
  {
    id: 'studio-news',
    name: '스튜디오 소식 원고',
    sections: [
      {
        heading: '독자와 전달할 소식',
      },
      {
        heading: '첫 문단',
      },
      {
        heading: '개발 현장 이야기',
      },
      {
        heading: '공개 전 확인',
        block: 'checkListItem',
      },
    ],
  },
  {
    id: 'creator-intro',
    name: '제작진 소개 글',
    sections: [
      {
        heading: '새로 합류한 제작자',
      },
      {
        heading: '이전 제작 경험과 배운 점',
      },
      {
        heading: '나의 배경',
      },
      {
        heading: '동료에게 소개할 취미',
      },
      {
        heading: '연락 방법',
        columns: ['채널', '응답 시간'],
      },
    ],
  },
  {
    id: 'publisher-account',
    name: '퍼블리셔 협업 영업안',
    sections: [
      {
        heading: '퍼블리셔 프로필',
        columns: ['지역', '담당 조직', '계약 관계'],
      },
      {
        heading: '파트너 목표',
        columns: ['타이틀', '기대 실적', '기간'],
      },
      {
        heading: '게임별 제안',
        columns: ['파트너 과제', '제안 게임', '효과'],
      },
      {
        heading: '관계 지도',
        columns: ['의사결정자', '역할', '소통 경로'],
      },
      {
        heading: '협의 일정',
        columns: ['다음 접점', '스튜디오 담당', '기한'],
      },
    ],
  },
  {
    id: 'sales-desk',
    name: '게임 사업 자료실',
    sections: [
      {
        heading: '타이틀 영업 안내',
      },
      {
        heading: '분기 판매 목표',
      },
      {
        heading: '사업팀 공지',
      },
      {
        heading: '영업 자료',
        columns: ['게임', '지역', '제안 자료'],
      },
      {
        heading: '사업 리드 메시지',
      },
      {
        heading: '연락 채널',
      },
      {
        heading: '공개 예정작',
        columns: ['게임', '공개일', '담당자'],
      },
      {
        heading: '사업팀 구성',
      },
      {
        heading: '퍼블리싱 사례',
      },
      {
        heading: '최근 갱신한 자료',
      },
    ],
  },
  {
    id: 'studio-writing',
    name: '게임 안내문 작성 기준',
    sections: [
      {
        heading: '안내문이 필요한 장면',
      },
      {
        heading: '게임의 말투와 어조',
        columns: ['대상', '상황', '권장 어조'],
      },
      {
        heading: '플레이어에게 쓰는 원칙',
      },
      {
        heading: '교정 참고표',
        columns: ['표현 유형', '권장 표현', '예외'],
      },
    ],
  },
  {
    id: 'content-direction',
    name: '플레이어 콘텐츠 운영 전략',
    sections: [
      {
        heading: '독자와 채널',
      },
      {
        heading: '콘텐츠 기둥',
        columns: ['주제', '형식', '발행 주기'],
      },
      {
        heading: '제작 흐름',
      },
      {
        heading: '성과 판정',
      },
    ],
  },
]);
