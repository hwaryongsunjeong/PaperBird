import { globalStyle } from '@vanilla-extract/css';
import { vars as v } from './theme.css';
globalStyle('*', { boxSizing: 'border-box' });
globalStyle('html,body', {
  margin: 0,
  background: v.color.background,
  color: v.color.text,
  fontFamily: v.font.body,
  fontSize: v.fontSize.md,
  lineHeight: v.leading.body,
});
globalStyle('button,input', { font: 'inherit', color: 'inherit' });
globalStyle('button', { cursor: 'pointer' });
globalStyle('button:disabled', { cursor: 'not-allowed' });
globalStyle(':focus-visible', {
  outline: '2px solid ' + v.color.info,
  outlineOffset: 2,
});
globalStyle('h1,h2,h3,p', { margin: 0 });
globalStyle('h1', {
  fontFamily: v.font.display,
  fontSize: v.fontSize.display,
  lineHeight: v.leading.display,
  fontWeight: v.weight.display,
  letterSpacing: '-.04em',
});
globalStyle('h2', {
  fontSize: v.fontSize.heading,
  lineHeight: v.leading.heading,
  fontWeight: v.weight.heading,
});
globalStyle('time,output', {
  fontFamily: v.font.number,
  fontVariantNumeric: 'tabular-nums',
});
globalStyle('code,pre', { fontFamily: v.font.code });
