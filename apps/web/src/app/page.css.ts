import { style } from '@vanilla-extract/css';
import { vars as v } from '@/styles/theme.css';
const gutter = 'max(6vw, calc((100vw - 1160px) / 2))';
export const nav = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '16px ' + gutter,
  borderBottom: '1px solid ' + v.color.line,
});
export const wordmark = style({
  fontSize: 22,
  fontWeight: 700,
  letterSpacing: '-.05em',
});
export const cta = style({
  display: 'inline-flex',
  gap: 10,
  alignItems: 'center',
  padding: '11px 18px',
  borderRadius: v.radius.sm,
  color: v.color.background,
  background: v.color.burgundy,
  fontWeight: 600,
  selectors: { '&:hover': { background: v.color.burgundyDark } },
});
export const hero = style({
  padding: 'clamp(48px,8vw,104px) ' + gutter,
  background: v.color.selected,
  display: 'grid',
  alignItems: 'center',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,330px),1fr))',
  gap: 'clamp(28px,5vw,72px)',
});
export const title = style({
  fontSize: 'clamp(34px,4.3vw,64px)',
  lineHeight: 1.14,
  letterSpacing: '-.055em',
  wordBreak: 'keep-all',
});
export const lead = style({
  fontSize: 18,
  lineHeight: 1.65,
  maxWidth: 460,
  marginTop: 24,
  color: v.color.muted,
  wordBreak: 'keep-all',
});
export const paper = style({
  background: v.color.paper,
  border: '1px solid ' + v.color.line,
  borderTop: '5px solid ' + v.color.burgundy,
  boxShadow: v.shadow.panel,
  padding: 'clamp(24px,3.2vw,48px)',
  borderRadius: v.radius.md,
  display: 'grid',
  gap: 12,
});
export const section = style({
  padding: '56px ' + gutter,
  display: 'grid',
  justifyItems: 'start',
  gap: 28,
});
export const grid = style({
  display: 'grid',
  width: '100%',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,190px),1fr))',
  gap: 12,
});
export const card = style({
  display: 'grid',
  alignContent: 'start',
  gap: 10,
  padding: 18,
  background: v.color.surface,
  border: '1px solid ' + v.color.line,
  borderRadius: v.radius.md,
});
export const footer = style({
  borderTop: '1px solid ' + v.color.line,
  color: v.color.muted,
  padding: '20px ' + gutter,
});
