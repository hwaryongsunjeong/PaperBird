export const templates = [
  '주간 보고',
  '일간 보고',
  '성과 보고',
  '개선 보고',
  '유저 반응 모니터링',
  '회의록',
  '회고',
  '장애 대응 보고',
  '업데이트 일정',
];
export const blocks = [
  '정보 패널',
  '노트 패널',
  '성공 패널',
  '경고 패널',
  '상태 라벨',
  '체크리스트',
  '결정 사항',
  '표',
  '2단 레이아웃',
  '펼치기',
  '인용',
  '코드 블록',
];
export const blockGroups = [
  '패널',
  '패널',
  '패널',
  '패널',
  '작업·상태',
  '작업·상태',
  '작업·상태',
  '표·레이아웃',
  '표·레이아웃',
  '표·레이아웃',
  '텍스트',
  '텍스트',
];
export const blockSamples = [
  '이번 주 배포는 12/1 점검 이후 진행돼요.',
  '출시 일정은 확정 전이라 변동될 수 있어요.',
  '겨울 이벤트 참여율이 목표를 넘었어요.',
  '결제 오류 핫픽스 전까지 문의가 늘 수 있어요.',
  '진행 중　검토대기　완료　반려',
  '☑ 점검 공지 초안　☐ QA 2차 확인',
  '결정　시즌 패스 가격은 현행 유지',
  '항목　　담당　　상태',
  '문제 상황　　　　개선 결과',
  '상세 로그 보기',
  '저사양 기기에서 프레임이 많이 떨어져요.',
  '// 서버 점검 로그',
];
export const people = ['이승열', '정하린', '김지훈', '안유진', '박서준'];
export const defaultBody = `1. 이번 주 요약
겨울 이벤트 2차를 예정대로 열었고 참여율이 목표보다 6%p 높았다. 로딩 시간 개선안은 검토 중이다.

2. 주요 진행 사항
항목 | 담당 | 상태 | 비고
겨울 이벤트 2차 오픈 | 정하린 | 완료 | 참여율 34%
로딩 시간 최적화 | 안지호 | 검토대기 | 첫 화면 4.1초 → 2.6초
결제 오류 핫픽스 | 김민재 | 완료 | 12/1 정기 점검 때 반영
신규 시즌 밸런스 테스트 | 이서준 | 진행 중 | QA 1차 완료, 2차 12/3

3. 이슈 및 리스크
Steam 추천 비율이 82%로 지난주보다 4%p 떨어졌다. 최적화와 버그 속성의 부정 리뷰가 늘었는데, 저사양 기기 프레임 저하와 결제 오류 언급이 많다. 핫픽스 반영 뒤 다음 주 반응을 다시 확인한다.

4. 다음 주 계획
/ 를 눌러 블록을 추가해 보세요.`;
export function load<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(sessionStorage.getItem('pb-ui-' + key) ?? 'null') ?? fallback
    );
  } catch {
    return fallback;
  }
}
export function save(key: string, value: unknown) {
  try {
    sessionStorage.setItem('pb-ui-' + key, JSON.stringify(value));
    return true;
  } catch {
    window.dispatchEvent(new Event('pb-save-error'));
    return false;
  }
}

export const improvementBody = `1. 문제 상황
업데이트 이후 첫 화면 로딩이 길어졌다는 유저 리뷰가 지난주보다 늘었다.

2. 개선 결과
측정 항목 | 개선 전 | 개선 후
첫 화면 진입 | 4.1초 | 2.6초
스테이지 로딩 | 3.2초 | 2.4초

3. 다음 계획
결제 오류 핫픽스를 12/1 정기 점검 때 반영한다.`;
export const improvementComments = [
  '첫 화면 4.1초 → 2.6초는 어떤 기기 기준인가요? 저사양 기준 수치도 함께 있으면 좋겠어요.',
  '중급 기기 기준이에요. 저사양 수치는 오후에 추가할게요.',
  '결제 오류 핫픽스 일정, 12/1 점검 때 맞죠?',
];

export const deliveredDocs = [
  { title: '겨울 이벤트 2차 성과 보고', author: '정하린', date: '11/26 15:20' },
  { title: '서버 점검 결과 보고', author: '이서준', date: '11/19 11:05' },
  {
    title: '신규 시즌 밸런스 테스트 결과',
    author: '김민재',
    date: '11/12 17:40',
  },
  { title: '10월 결제 지표 회고', author: '정유나', date: '11/3 10:30' },
];
