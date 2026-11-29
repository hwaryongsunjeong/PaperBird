import { style, styleVariants, globalStyle } from '@vanilla-extract/css';
import { vars as v } from '@/styles/theme.css';
export const button = style({
  border: '1px solid transparent',
  borderRadius: v.radius.sm,
  background: 'transparent',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: v.space.sm,
  minHeight: v.size.control,
  padding: v.inset.button,
  fontWeight: v.weight.caption,
  whiteSpace: 'nowrap',
  selectors: {
    '&:hover': { background: v.color.surface },
    '&:disabled': { opacity: 0.55 },
  },
});
export const variants = styleVariants({
  primary: {
    background: v.color.burgundy,
    color: v.color.background,
    selectors: { '&:hover': { background: v.color.burgundyDark } },
  },
  secondary: { borderColor: v.color.line, background: v.color.background },
  solid: {
    background: v.color.text,
    color: v.color.background,
    selectors: { '&:hover': { background: v.color.muted } },
  },
  ghost: {},
  icon: { width: v.size.control, padding: 0 },
});
export const input = style({
  outlineOffset: 1,
  minWidth: 0,
  width: '100%',
  border: '1px solid ' + v.color.line,
  background: v.color.background,
  borderRadius: v.radius.sm,
  minHeight: v.size.control,
  padding: v.inset.input,
  selectors: { '&::placeholder': { color: v.color.muted } },
});
export const pop = style({ position: 'relative', display: 'inline-flex' });
export const menu = style({
  position: 'absolute',
  zIndex: 6,
  right: 0,
  top: 'calc(100% + 4px)',
  minWidth: '180px',
  maxHeight: 'min(48vh,400px)',
  overflow: 'auto',
  padding: v.space.sm,
  background: v.color.background,
  color: v.color.text,
  border: '1px solid ' + v.color.line,
  borderRadius: v.radius.md,
  boxShadow: v.shadow.panel,
});
globalStyle(menu + ' button', { width: '100%', justifyContent: 'flex-start' });
export const dialog = style({
  border: '1px solid ' + v.color.line,
  borderRadius: v.radius.lg,
  padding: 0,
  minWidth: 'min(420px,92vw)',
  maxWidth: '94vw',
  maxHeight: '90dvh',
  boxShadow: v.shadow.panel,
  color: v.color.text,
  background: v.color.background,
  selectors: { '&::backdrop': { background: v.overlay } },
});
export const wide = style({
  width: 'min(800px,94vw)',
  margin: '60px auto auto',
});
export const dialogHead = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: v.inset.dialogHead,
  borderBottom: '1px solid ' + v.color.line,
});
export const body = style({
  padding: v.space.lg,
  display: 'grid',
  gap: v.space.md,
});
export const badge = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: v.space.sm,
  color: v.color.muted,
  fontSize: v.fontSize.sm,
  fontWeight: v.weight.caption,
});
export const dot = style({
  width: 9,
  height: 9,
  borderRadius: v.radius.pill,
  border: '1px solid ' + v.color.ink40,
});
export const dots = styleVariants({
  writing: { background: v.status.writing },
  written: { background: v.status.written },
  pending_review: { background: v.status.pending_review },
  in_review: { background: v.status.in_review },
  confirmed: { background: v.status.confirmed },
});
export const hint = style({
  display: 'inline-flex',
  position: 'relative',
  selectors: {
    '&::after': {
      opacity: 0,
      pointerEvents: 'none',
      transition: 'opacity 80ms ease 380ms',
      content: 'attr(data-tip)',
      position: 'absolute',
      zIndex: 8,
      top: 'calc(100% + 4px)',
      left: 0,
      color: v.color.background,
      background: v.color.text,
      padding: v.inset.tooltip,
      borderRadius: v.radius.sm,
      fontSize: v.fontSize.sm,
      whiteSpace: 'nowrap',
    },
    '&:hover::after,&:focus-within::after': { opacity: 1 },
  },
});

export const sideMenu = style({
  position: 'fixed',
  left: 'auto',
  right: 'auto',
  top: 'auto',
  marginLeft: 30,
});

export const gridMenu = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3,1fr)',
  gap: 2,
});
