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
  selectors: { '&&:hover': { background: 'transparent' } },
});
export const searchBox = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: v.space.sm,
  maxWidth: '650px',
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
  background: v.color.background,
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
  height: 32,
  width: '100%',
  justifyContent: 'flex-start',
  fontSize: v.fontSize.md,
});
export const active = style({
  background: v.color.selected,
  boxShadow: 'inset 3px 0 ' + v.color.burgundy,
});
export const divider = style({
  border: 0,
  borderTop: line,
  margin: v.inset.divider,
});
export const treeUl = style({ listStyle: 'none', margin: 0, paddingLeft: 0 });
globalStyle(treeUl + ' ' + treeUl, {
  paddingLeft: 14,
  borderLeft: line,
});
export const treeRow = style({
  minHeight: 32,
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
  position: 'relative',
  minWidth: 0,
  flex: 1,
  color: v.color.text,
  background: v.color.background,
});
export const paperBody = style({
  width: 'min(calc(100% - 104px),760px)',
  margin: '0 auto',
  padding: '72px 0 130px',
  '@media': {
    '(max-width:760px)': { width: 'calc(100% - 32px)', paddingTop: 32 },
  },
});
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

  paddingTop: v.space.md,
});
export const numeric = style({
  fontFamily: v.font.number,
  fontVariantNumeric: 'tabular-nums',
});
globalStyle(paper + ' .bn-editor', {
  paddingInline: 0,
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
export const docMain = style({ padding: 0 });
globalStyle(docMain + ' > div', { maxWidth: 'none' });
export const pageHead = style({
  height: 56,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: '0 20px',
  borderBottom: line,
  background: v.color.background,
  position: 'sticky',
  top: v.size.top,
  zIndex: 2,
});
globalStyle(pageHead + ' nav', { margin: 0 });
export const toolbar = style({
  minHeight: 45,
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 2,
  padding: '4px 12px',
  borderBottom: line,
  background: v.color.background,
  position: 'sticky',
  top: 'calc(' + v.size.top + ' + 56px)',
  zIndex: 2,
});
export const editorColumns = style({
  display: 'flex',
  position: 'relative',
  minHeight: 'calc(100dvh - 149px)',
});
export const templatePanel = style({
  width: 'min(400px,40%)',
  minWidth: 270,
  borderLeft: line,
  padding: '12px 16px',
  height: 'calc(100dvh - 149px)',
  position: 'sticky',
  top: 149,
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  background: v.color.background,
  '@media': {
    '(max-width:760px)': {
      position: 'fixed',
      right: 0,
      bottom: 0,
      top: 'auto',
      width: 'min(400px,94vw)',
      zIndex: 3,
      boxShadow: v.shadow.panel,
    },
  },
});
globalStyle(templatePanel + ' .' + searchBox, {
  minHeight: 32,
  flex: 'none',
  margin: 0,
  maxWidth: 'none',
});
globalStyle(templatePanel + ' .' + docRow, {
  flexShrink: 0,
  border: 0,
  padding: '9px 4px',
});
globalStyle(templatePanel + ' > header', { borderBottom: line });
globalStyle(templatePanel + ' .' + tile, {
  background: v.color.selected,
  color: v.color.info,
});
export const chips = style({ display: 'flex', gap: 4, flexWrap: 'wrap' });
globalStyle(chips + ' button', {
  borderRadius: v.radius.pill,
  minHeight: 24,
  padding: '2px 8px',
  background: v.color.bar,
  fontSize: v.fontSize.sm,
});
globalStyle(chips + ' button[aria-pressed=true]', {
  background: v.color.selected,
  color: v.color.burgundy,
});
export const quickTemplates = style({
  position: 'absolute',
  bottom: 24,
  left: 'clamp(16px,9%,180px)',
  maxWidth: 'min(500px,55%)',
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
  padding: 8,
  background: v.color.background,
  border: line,
  borderRadius: v.radius.md,
});
export const byline = style({
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  fontSize: v.fontSize.sm,
  color: v.color.muted,
  margin: '20px 0',
});
globalStyle(paper + ' details', {
  fontSize: v.fontSize.sm,
  color: v.color.muted,
  margin: '12px 0',
});
globalStyle(paper + ' details summary', { cursor: 'pointer' });
export const spaceCrumb = style({
  height: 56,
  padding: '16px 20px',
  borderBottom: line,
});
export const spaceBanner = style({
  height: 186,
  background: 'linear-gradient(115deg,#2797a3,#2c4279)',
});
export const spaceBody = style({
  maxWidth: 760,
  margin: '0 auto',
  padding: '0 16px 40px',
});
export const spaceMark = style({
  width: 72,
  height: 72,
  display: 'grid',
  placeItems: 'center',
  margin: '-36px auto 40px',
  position: 'relative',
  background: '#7952ac',
  color: v.color.background,
  borderRadius: v.radius.md,
});
globalStyle(spaceBody + ' h1', { textAlign: 'center' });
globalStyle(spaceBody + ' section', { marginTop: 40 });
export const startCard = style({
  border: line,
  borderRadius: v.radius.md,
  padding: 0,
  overflow: 'hidden',
  textAlign: 'left',
  background: v.color.surface,
  display: 'grid',
  gap: 6,
});
export const startArt = style({
  height: 130,
  display: 'grid',
  placeItems: 'center',
  background: '#cfe1fd',
  color: v.color.burgundy,
});
globalStyle(startCard + ' > strong, ' + startCard + ' > small', {
  padding: '0 12px',
});
globalStyle(startCard + ' > small', { paddingBottom: 14 });
globalStyle(gnb + ' > ' + searchBox, { margin: '0 0 0 clamp(0px,9vw,135px)' });
globalStyle(gnb + ' input', {
  background: v.color.background,
  borderColor: v.color.ink40,
});
globalStyle(side + ' input', { margin: '4px 0 8px' });
globalStyle(inner + ' > .' + row + ' > input', { maxWidth: 216 });
globalStyle('.bn-editor [data-is-empty-and-focused]::before', {
  color: v.color.muted,
});

export const moveTree = style({
  minHeight: 150,
  maxHeight: 260,
  overflow: 'auto',
});
globalStyle(docRow + '[aria-pressed=true]', { background: v.color.selected });
export const startLink = style({
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  padding: '8px 12px 14px',
  color: v.color.muted,
  fontSize: v.fontSize.sm,
});
export const location = style({
  display: 'block',
  fontSize: v.fontSize.sm,
  color: v.color.muted,
  marginTop: 2,
});
export const recentCards = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,240px),1fr))',
  gap: 16,
});
globalStyle(recentCards + ' > button', {
  border: line,
  borderRadius: 8,
  padding: 16,
  flexWrap: 'wrap',
  minHeight: 96,
});
globalStyle(recentCards + ' time', { width: '100%' });
globalStyle(cardBody, {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  height: 66,
});
globalStyle(cover, {
  padding: '0 16px',
  height: 88,
  background: v.color.surface,
  border: 0,
});
globalStyle(sheet, {
  width: '100%',
  maxWidth: 'none',
  transform: 'none',
  borderRadius: '4px 4px 0 0',
});
globalStyle(startCard, {
  minHeight: 254,
  gridTemplateRows: '130px auto 1fr auto',
});
globalStyle(inner + '[data-view=home] h2', {
  fontSize: 16,
  lineHeight: '24px',
});
globalStyle(inner + '[data-view=recent] h1, ' + inner + '[data-view=mine] h1', {
  fontSize: 24,
  lineHeight: '32px',
});
globalStyle(
  inner +
    '[data-view=recent] section > button, ' +
    inner +
    '[data-view=mine] section > button',
  { height: 54, padding: '4px 16px', border: line, borderBottom: 0 },
);
globalStyle(
  inner +
    '[data-view=recent] section > button:last-child, ' +
    inner +
    '[data-view=mine] section > button:last-child',
  { borderBottom: line },
);
globalStyle(gnb + ' button[aria-label=만들기] + [role=menu]', {
  left: 0,
  right: 'auto',
  minWidth: 220,
});
globalStyle('dialog[open] > div:last-child > .' + row + ':last-child', {
  justifyContent: 'flex-end',
});
export const hoverDoc = style({
  width: 'min(440px,42vw)',
  maxHeight: 'min(64dvh,560px)',
  overflow: 'hidden',
  pointerEvents: 'none',
  background: v.color.background,
  boxShadow: v.shadow.panel,
  border: line,
  borderRadius: 8,
  padding: 14,
});
export const hoverPreview = style({
  position: 'fixed',
  width: 300,
  zIndex: 3,
  background: v.color.background,
  border: line,
  borderRadius: 8,
  padding: 16,
  boxShadow: v.shadow.panel,
  pointerEvents: 'none',
});
export const artSheet = style({
  display: 'grid',
  gridTemplateColumns: '24px 1fr',
  gap: 8,
  width: '68%',
  maxWidth: 170,
  height: 86,
  padding: 14,
  background: v.color.background,
  borderRadius: 5,
  boxShadow: v.shadow.paper,
  justifySelf: 'center',
  alignSelf: 'end',
});
globalStyle(artSheet + ' i', {
  display: 'block',
  height: 6,
  background: v.color.line,
  gridColumn: '1/-1',
});
globalStyle(artSheet + ' i:first-of-type', {
  gridColumn: '2',
  alignSelf: 'center',
  background: v.color.selected,
});
globalStyle(startCard + ':nth-child(2) ' + artSheet, {
  transform: 'rotate(-5deg)',
});
globalStyle(startCard + ':nth-child(3) ' + artSheet, {
  borderLeft: '5px solid ' + v.color.info,
});
globalStyle(startCard + ':nth-child(4) ' + artSheet, {
  transform: 'rotate(3deg)',
});
globalStyle(inner + '[data-view=home]', { paddingTop: 12 });
globalStyle(
  inner +
    '[data-view=recent] > .' +
    row +
    ' button, ' +
    inner +
    '[data-view=mine] > .' +
    row +
    ' button',
  {
    borderRadius: v.radius.pill,
    fontSize: v.fontSize.sm,
    background: v.color.bar,
    minHeight: 28,
  },
);
globalStyle(
  inner +
    '[data-view=recent] > .' +
    row +
    ' button[aria-pressed=true], ' +
    inner +
    '[data-view=mine] > .' +
    row +
    ' button[aria-pressed=true]',
  { color: v.color.burgundy, background: v.color.selected },
);

export const resize = style({
  position: 'sticky',
  top: v.size.top,
  height: 'calc(100dvh - ' + v.size.top + ')',
  width: 6,
  marginLeft: -3,
  marginRight: -3,
  flexShrink: 0,
  zIndex: 2,
  cursor: 'col-resize',
  touchAction: 'none',
  selectors: {
    '&:hover,&:focus-visible,&:active': { background: v.color.burgundy },
  },
  '@media': { '(max-width:850px)': { display: 'none' } },
});
export const draggedRow = style({ opacity: 0.45 });
export const dropTarget = style({
  outline: '2px solid ' + v.color.dropOutline,
  outlineOffset: -2,
});
export const headingAnchor = style({
  opacity: 0,
  color: v.color.muted,
  selectors: { 'h2:hover &, &:focus-visible': { opacity: 1 } },
});

export const navLine = style({ display: 'flex', alignItems: 'center' });

export const edgeCollapse = style({
  position: 'sticky',
  top: 'calc(' + v.size.top + ' + 12px)',
  alignSelf: 'flex-start',
  marginTop: 12,
  marginLeft: -12,
  marginRight: -12,
  width: 24,
  height: 24,
  zIndex: 3,
  opacity: 0,
  border: line,
  borderRadius: v.radius.pill,
  background: v.color.background,
  color: v.color.muted,
  selectors: {
    [`${resize}:hover + &, ${resize}:focus-visible + &, &:hover, &:focus-visible`]:
      { opacity: 1 },
  },
  '@media': { '(max-width:850px)': { display: 'none' } },
});

export const editorRail = style({
  position: 'fixed',
  bottom: 24,
  right: 12,
  display: 'grid',
  zIndex: 2,
  padding: 3,
  background: v.color.background,
  border: line,
  borderRadius: v.radius.md,
  boxShadow: v.shadow.panel,
});
export const spaceForm = style({ display: 'grid', gap: 14, padding: 20 });
export const catalogLayout = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: 20,
});
export const catalogCards = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,195px),1fr))',
  gap: 12,
  flex: 1,
  minWidth: 0,
});
globalStyle(catalogCards + ' button', {
  display: 'grid',
  alignContent: 'start',
  textAlign: 'left',
  padding: 16,
  gap: 10,
});
export const catalogDetail = style({
  position: 'sticky',
  top: 60,
  width: 'min(38%,420px)',
  maxHeight: 'calc(100dvh - 72px)',
  overflowY: 'auto',
  border: line,
  padding: 16,
  background: v.color.background,
});
export const miniTable = style({
  borderCollapse: 'collapse',
  width: '100%',
  fontSize: 12,
});
globalStyle(miniTable + ' :is(th,td)', { border: line, padding: 4 });
export const railWithPanel = style({
  '@media': { '(max-width:760px)': { display: 'none' } },
});

export const spaceFilter = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0,1fr) auto',
  alignItems: 'center',
  gap: 4,
});
