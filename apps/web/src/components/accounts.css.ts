import { style, globalStyle } from '@vanilla-extract/css';
import { vars } from '../styles/theme.css';
export const center = style({
  minHeight: '100dvh',
  display: 'grid',
  placeItems: 'center',
  background: vars.color.surface,
  padding: 20,
});
export const card = style({
  width: 'min(100%, 420px)',
  background: vars.color.background,
  padding: 32,
  borderRadius: 12,
  border: '1px solid ' + vars.color.line,
  display: 'grid',
  gap: 16,
});
export const admin = style({
  maxWidth: 960,
  margin: '32px auto',
  padding: 24,
  display: 'grid',
  gap: 24,
});
export const form = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'end',
  gap: 12,
});
globalStyle(card + ' label, ' + form + ' label', { display: 'grid', gap: 6 });
globalStyle(card + ' input, ' + form + ' input, ' + form + ' select', {
  padding: '8px 10px',
  border: '1px solid ' + vars.color.ink40,
  borderRadius: 4,
  font: 'inherit',
});
globalStyle(admin + ' td, ' + admin + ' th', {
  padding: 8,
  borderBottom: '1px solid ' + vars.color.line,
  textAlign: 'left',
});
export const error = style({ color: vars.color.error });
