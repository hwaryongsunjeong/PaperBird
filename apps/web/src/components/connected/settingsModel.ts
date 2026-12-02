import type { Space } from '@/lib/server-api/client';
export type Notifications = {
  documentStatus: boolean;
  reportArrival: boolean;
  comments: boolean;
};
export type Profile = {
  id: string;
  name: string;
  job: string;
  bio: string;
  focus: string;
  hours: string;
  timezone: string;
  avatar: string;
  notifications: Notifications;
};
export type SpaceSettings = Space & {
  description: string;
  avatar: string;
  report: { enabled: boolean; notify: boolean; language: 'all' | 'ko' | 'en' };
};
export const spaceColors = {
  차콜: '#52525b',
  버건디: '#7a1f2e',
  청회색: '#6b7c91',
  갈색: '#9c7556',
  녹색: '#628b55',
  보라: '#7047eb',
};
export function profileBody(p: Profile) {
  const { name, job, bio, focus, hours, timezone, avatar } = p;
  return { name, job, bio, focus, hours, timezone, avatar };
}
export function spaceBody(s: SpaceSettings) {
  const { name, description, avatar, color, gameId } = s;
  return { name, description, avatar, color, gameId };
}
export const emptyPasswords = { current: '', next: '', confirm: '' };
