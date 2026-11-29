import { globalStyle, style } from '@vanilla-extract/css';
import { vars as v } from '@/styles/theme.css';
const line = '1px solid ' + v.color.line;
export const layout = style({
  minHeight: '100dvh',
  background: v.color.background,
});
export const gnb = style({
  height: v.size.top,
  position: 'sticky',
  top: 0,
  zIndex: 4,
  background: v.color.background,
  borderBottom: line,
  display: 'flex',
  alignItems: 'center',
  gap: v.space.md,
  padding: v.inset.gnb,
});
export const brand = style({
  fontFamily: v.font.display,
  fontWeight: v.weight.display,
  fontSize: v.fontSize.wordmark,
  letterSpacing: '-.07em',
  minWidth: '96px',
});
export const searchBox = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: v.space.sm,
  maxWidth: '470px',
  flex: 1,
  margin: '0 auto',
  color: v.color.muted,
});
globalStyle(searchBox + ' > svg', {
  position: 'absolute',
  left: 12,
  pointerEvents: 'none',
});
globalStyle(searchBox + ' input', {
  paddingLeft: 38,
  background: v.color.surface,
});
export const results = style({
  position: 'absolute',
  top: '100%',
  left: 0,
  right: 0,
  background: v.color.background,
  border: line,
  boxShadow: v.shadow.panel,
  zIndex: 4,
  borderRadius: v.radius.md,
  padding: v.space.sm,
});
export const split = style({
  display: 'flex',
  minHeight: 'calc(100dvh - ' + v.size.top + ')',
});
export const side = style({
  position: 'sticky',
  top: v.size.top,
  height: 'calc(100dvh - ' + v.size.top + ')',
  width: v.size.side,
  flexShrink: 0,
  padding: v.inset.sidebar,
  background: v.color.surface,
  borderRight: line,
  overflowY: 'auto',
  '@media': { '(max-width:850px)': { display: 'none' } },
});
export const mobileOpen = style({
  '@media': {
    '(max-width:850px)': {
      display: 'block',
      position: 'fixed',
      zIndex: 3,
      left: 0,
      boxShadow: v.shadow.panel,
    },
  },
});
export const collapsed = style({
  '@media': { '(min-width:851px)': { display: 'none' } },
});
export const sideTitle = style({
  display: 'flex',
  alignItems: 'center',
  gap: v.space.sm,
  padding: v.inset.spaceTitle,
});
export const tile = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  background: v.color.bar,
  color: v.color.paperText,
  borderRadius: v.radius.md,
  flexShrink: 0,
});
export const small = style({
  fontSize: v.fontSize.sm,
  lineHeight: v.leading.caption,
  color: v.color.muted,
  fontWeight: v.weight.caption,
});
export const navItem = style({
  width: '100%',
  justifyContent: 'flex-start',
  fontSize: v.fontSize.md,
});
export const active = style({ background: v.color.selected });
export const divider = style({
  border: 0,
  borderTop: line,
  margin: v.inset.divider,
});
export const treeUl = style({ listStyle: 'none', margin: 0, paddingLeft: 0 });
globalStyle(treeUl + ' ' + treeUl, {
  paddingLeft: 14,
  borderLeft: line,
  marginLeft: 12,
});
export const treeRow = style({
  display: 'flex',
  alignItems: 'center',
  borderRadius: v.radius.sm,
  minWidth: 0,
  selectors: { '&:hover': { background: v.color.background } },
});
export const treeText = style({
  justifyContent: 'flex-start',
  padding: v.inset.treeRow,
  minWidth: 0,
  overflow: 'hidden',
  flex: 1,
  fontSize: v.fontSize.md,
});
export const ellipsis = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});
export const treeAction = style({
  display: 'none',
  alignItems: 'center',
  selectors: {
    [`${treeRow}:hover &,${treeRow}:focus-within &`]: {
      display: 'inline-flex',
    },
  },
});
globalStyle(treeAction + ' button', { width: 24, minHeight: 26, padding: 2 });
export const main = style({
  minWidth: 0,
  flex: 1,
  padding: v.inset.canvas,
});
export const inner = style({ maxWidth: v.size.main, margin: '0 auto' });
export const crumb = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: v.space.sm,
  color: v.color.muted,
  fontSize: v.fontSize.sm,
  marginBottom: v.space.lg,
});
globalStyle(crumb + ' button', {
  fontSize: 'inherit',
  minHeight: 'auto',
  padding: v.inset.crumb,
});
export const row = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: v.space.sm,
});
export const between = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: v.space.md,
  flexWrap: 'wrap',
});
export const section = style({ marginTop: v.space.lg });
export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,195px),1fr))',
  gap: v.space.md,
  marginTop: v.space.md,
});
export const card = style({
  display: 'grid',
  textAlign: 'left',
  overflow: 'hidden',
  border: line,
  borderRadius: v.radius.md,
  background: v.color.background,
  padding: 0,
  selectors: {
    '&:hover': { borderColor: v.color.paperLine, boxShadow: v.shadow.paper },
  },
});
export const cover = style({
  height: 108,
  overflow: 'hidden',
  position: 'relative',
  background: v.color.paper,
  borderBottom: line,
  padding: v.inset.cover,
});
export const sheet = style({
  background: v.color.background,
  border: '1px solid ' + v.color.softLine,
  boxShadow: v.shadow.paper,
  borderRadius: v.radius.sheet,
  width: '78%',
  maxWidth: 190,
  minHeight: 105,
  margin: 'auto',
  padding: v.inset.sheet,
  transform: 'rotate(-3deg)',
  color: v.color.paperText,
});
globalStyle(sheet + ' i', {
  display: 'block',
  height: 3,
  background: v.color.softLine,
  marginTop: 7,
});
export const cardBody = style({
  display: 'grid',
  gap: v.space.xs,
  padding: v.space.md,
});
export const docRow = style({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: v.space.md,
  textAlign: 'left',
  padding: v.inset.listRow,
  border: 0,
  borderBottom: line,
  background: v.color.background,
  selectors: { '&:hover': { background: v.color.surface } },
});
export const push = style({ marginLeft: 'auto' });
export const empty = style({
  padding: v.inset.empty,
  background: v.color.surface,
  borderRadius: v.radius.sm,
  color: v.color.muted,
  fontSize: v.fontSize.md,
});
export const skeleton = style({
  height: 64,
  background: v.color.surface,
  borderRadius: v.radius.md,
  marginBlock: v.space.sm,
});
export const calloutStyle = style({
  padding: v.space.md,
  borderLeft: '3px solid ' + v.color.paperLine,
  background: v.color.bar,
});
export const formError = style({
  color: v.color.error,
  background: v.color.background,
  padding: v.space.md,
});
export const gallery = style({
  display: 'grid',
  gridTemplateColumns: '165px minmax(220px,1fr) minmax(260px,.85fr)',
  height: 'min(650px,73dvh)',
  '@media': {
    '(max-width:760px)': {
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
      height: '76dvh',
    },
  },
});
export const galleryCol = style({
  padding: v.space.md,
  overflow: 'auto',
  borderRight: line,
  '@media': { '(max-width:760px)': { minHeight: 120 } },
});
export const detail = style({
  background: v.color.paper,
  color: v.color.paperText,
  padding: v.space.lg,
  overflow: 'auto',
});
export const previewPage = style({
  background: v.color.background,
  padding: v.space.md,
  border: '1px solid ' + v.color.softLine,
  marginBlock: v.space.md,
  boxShadow: v.shadow.paper,
});
export const paper = style({
  maxWidth: v.size.page,
  margin: v.inset.pageMargin,
  background: v.color.paper,
  color: v.color.paperText,
  border: '1px solid ' + v.color.softLine,
  borderRadius: v.radius.md,
  boxShadow: v.shadow.paper,
  overflow: 'hidden',
});
export const paperBar = style({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: v.space.md,
  background: v.color.bar,
  padding: v.inset.paperBar,
  borderBottom: '1px solid ' + v.color.paperLine,
});
export const paperBody = style({ padding: v.inset.paperBody });
export const titleInput = style({
  fontFamily: v.font.display,
  fontSize: v.fontSize.display,
  lineHeight: v.leading.display,
  fontWeight: v.weight.display,
  background: 'transparent',
  border: 0,
  width: '100%',
  color: v.color.paperText,
});
export const docSection = style({
  marginTop: v.space.lg,
  borderTop: '1px solid ' + v.color.softLine,
  paddingTop: v.space.md,
});
export const numeric = style({
  fontFamily: v.font.number,
  fontVariantNumeric: 'tabular-nums',
});
globalStyle(paper + ' .bn-editor', {
  paddingInline: 24,
  background: v.color.paper,
  color: v.color.paperText,
  fontFamily: v.font.body,
});
globalStyle(gnb, {
  '@media': {
    '(max-width:600px)': {
      paddingInline: v.space.sm,
      gap: v.space.xs,
      flexWrap: 'wrap',
      height: 'auto',
      minHeight: v.size.top,
      paddingBlock: v.space.sm,
    },
  },
});
globalStyle(gnb + ' > ' + searchBox, {
  '@media': {
    '(max-width:600px)': { order: 1, flexBasis: '100%', maxWidth: 'none' },
  },
});
globalStyle(galleryCol + ' button[aria-pressed=true]', {
  background: v.color.surface,
});
