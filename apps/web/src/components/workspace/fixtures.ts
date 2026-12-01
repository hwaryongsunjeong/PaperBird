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
export const defaultBody = `1. 이번 주 요약
겨울 이벤트 2차를 예정대로 열었고 참여율이 목표보다 6%p 높았다. 로딩 시간 개선안은 검토 중이다.

2. 주요 진행 사항
항목 | 담당 | 상태 | 비고
겨울 이벤트 2차 오픈 | 정하린 | 완료 | 참여율 34%
로딩 시간 최적화 | 안지호 | 검토대기 | 첫 화면 4.1초 → 2.6초
배포 오류 핫픽스 | 김민재 | 완료 | 긴급 패치

3. 이슈 및 리스크
Steam 추천 비율과 최적화 관련 피드백을 다음 주에도 살핀다.

4. 다음 주 계획
개선할 항목과 담당자를 기록해요.`;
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
