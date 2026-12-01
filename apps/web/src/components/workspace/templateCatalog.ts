export const templateCatalog = [
  {
    id: 'weekly-report',
    name: '주간 보고',
    kind: '주간 보고',
    uses: 48,
    aliases: [],
  },
  {
    id: 'daily-report',
    name: '일간 보고',
    kind: '일간 보고',
    uses: 212,
    aliases: [],
  },
  {
    id: 'performance-report',
    name: '성과 보고',
    kind: '성과 보고',
    uses: 9,
    aliases: [],
  },
  {
    id: 'improvement-report',
    name: '개선 보고',
    kind: '개선 보고',
    uses: 14,
    aliases: [],
  },
  {
    id: 'user-reactions',
    usable: false,
    name: '유저 반응 보고서',
    kind: '유저 반응 모니터링',
    uses: 52,
    aliases: ['유저 반응 모니터링'],
  },
  {
    id: 'live-meeting',
    name: '라이브 회의록',
    kind: '회의록',
    uses: 21,
    aliases: ['회의록'],
  },
  {
    id: 'patch-retrospective',
    name: '패치 회고',
    kind: '회고',
    uses: 6,
    aliases: ['회고'],
  },
  {
    id: 'bug-report',
    name: '버그 리포트 정리',
    kind: '장애 대응 보고',
    uses: 11,
    aliases: ['장애 대응 보고'],
  },
  {
    id: 'personal-weekly',
    name: '내 주간 업무 정리',
    kind: '주간 보고',
    uses: 7,
    aliases: ['업데이트 일정'],
  },
];

export function findTemplate(value: string) {
  return templateCatalog.find(
    (item) =>
      item.id === value || item.name === value || item.aliases.includes(value),
  );
}

export function templateId(value: string) {
  return findTemplate(value)?.id ?? value;
}

export function templateSearchText(value: string) {
  const item = findTemplate(value);
  return item
    ? [item.id, item.name, item.kind, ...item.aliases].join(' ')
    : value;
}
