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
  '요약',
  '주요 지표',
  '체크리스트',
  '주의 사항',
  '상태 배지',
  '인용문',
  '구분선',
  '표',
  '이미지',
  '번호 목록',
  '일정',
  '참고 링크',
];
export const people = ['이승열', '정하린', '김지훈', '안유진', '박서준'];
export const defaultBody =
  '1. 이번 주 요약\n이번 주 주요 업데이트와 유저 반응을 정리해요.\n\n2. 주요 지표\n추천 비율과 리뷰 수를 확인해요.\n\n3. 다음 주 계획\n개선할 항목과 담당자를 기록해요.';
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
  sessionStorage.setItem('pb-ui-' + key, JSON.stringify(value));
}
