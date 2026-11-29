import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '@/styles/theme.css';
export const layout = style({
  minHeight: '100dvh',
  display: 'grid',
  gridTemplateColumns: 'minmax(190px, 18rem) minmax(0,1fr)',
  '@media': { '(max-width:680px)': { gridTemplateColumns: '1fr' } },
});
export const side = style({
  background: vars.color.surface,
  borderRight: '1px solid ' + vars.color.line,
  padding: vars.space.md,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: vars.space.sm,
});
export const main = style({
  padding: 'clamp(1rem,4vw,4rem)',
  maxWidth: '1100px',
  minWidth: 0,
});
export const row = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: vars.space.sm,
  marginBlock: vars.space.md,
});
export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,220px),1fr))',
  gap: vars.space.md,
});
export const card = style({
  display: 'grid',
  gap: vars.space.sm,
  textAlign: 'left',
  background: vars.color.background,
  padding: vars.space.md,
  border: '1px solid ' + vars.color.line,
  borderRadius: '8px',
  cursor: 'pointer',
});
export const calloutStyle = style({
  padding: vars.space.md,
  borderLeft: '4px solid ' + vars.color.muted,
  background: vars.color.surface,
});
globalStyle(layout + ' :is(input,select,button)', {
  font: 'inherit',
  color: vars.color.text,
});
globalStyle(layout + ' :is(input,select)', {
  padding: vars.space.sm,
  maxWidth: '100%',
  boxSizing: 'border-box',
});
globalStyle(side + ' ul', {
  paddingInlineStart: vars.space.md,
  listStyle: 'none',
});
globalStyle(side + ' button', {
  textAlign: 'left',
  padding: vars.space.sm,
  cursor: 'pointer',
});
globalStyle(main + ' section', { marginBlock: vars.space.lg });
