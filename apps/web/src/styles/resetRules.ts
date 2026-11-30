import type { globalStyle } from '@vanilla-extract/css';

export function applyReset(emit: typeof globalStyle) {
  emit('*, *::before, *::after', { boxSizing: 'border-box' });
  // BlockNote owns the typography and markers of its editable and read-only content.
  const outsideEditor = ':not(:where(.bn-container, .bn-container *))';
  function reset(selector: string, rules: Parameters<typeof globalStyle>[1]) {
    emit(':where(' + selector + ')' + outsideEditor, rules);
  }
  reset('body,h1,h2,h3,h4,h5,h6,p,ul,ol,dl,dd,figure,blockquote,pre', {
    margin: 0,
    padding: 0,
  });
  reset('body', { lineHeight: 1.5, WebkitFontSmoothing: 'antialiased' });
  reset('ul,ol', { listStyle: 'none' });
  reset('a', { color: 'inherit', textDecoration: 'none' });
  reset('button,input,select,textarea', { font: 'inherit', color: 'inherit' });
  reset('button', {
    background: 'none',
    border: 0,
    padding: 0,
    cursor: 'pointer',
  });
  reset('img,svg,video', { display: 'block', maxWidth: '100%' });
  reset('table', { borderCollapse: 'collapse' });
}
