// 열 이름은 스튜디오 업무에 맞춘 초기 구조다. 열 제목은 제출 내용으로 세지 않는다.
export const sectionColumns: Record<string, Record<number, string[]>> = {
  'one-on-one': {
    0: ['팀원', '지난 스프린트의 집중 과제', '다음 스프린트의 목표'],
    1: ['논의할 일', '개발 맥락', '합의 내용'],
  },
  'priority-grid': { 1: ['기능', '플레이 효과', '구현 비용'] },
  'risk-grid': { 1: ['위험', '빈도', '영향'] },
  'player-journey': { 1: ['단계', '플레이어 행동', '경험'] },
  capacity: { 1: ['직군', '가용 인원', '투입 주차'] },
  'campaign-run': { 1: ['매체', '집행 기간', '담당자'] },
  timeline: { 0: ['단계', '시작일', '목표일'] },
  'milestone-list': { 0: ['단계', '산출물', '검수 담당'] },
  decision: { 1: ['참여자', '결정 역할', '책임 범위'] },
  'incident-review': { 1: ['시각', '관찰 사항', '조치'] },
  objectives: { 1: ['측정 대상', '기준값', '목표값'] },
};
