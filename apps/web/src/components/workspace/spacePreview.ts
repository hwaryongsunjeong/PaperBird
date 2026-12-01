export const colors = {
  차콜: 'var(--pb-text-secondary)',
  버건디: 'var(--pb-brand)',
  청회색: 'var(--pb-avatar-jeong)',
  갈색: 'var(--pb-avatar-kim)',
  녹색: 'var(--pb-avatar-an)',
  보라: 'var(--pb-weekly-fg)',
};
export type Color = keyof typeof colors;
export type Space = { name: string; color: Color; steamAppId: string | null };
const key = 'pb-first-space';
export function saveSpace(space: Space) {
  sessionStorage.setItem(key, JSON.stringify(space));
}
export function readSpace(): Space | null {
  try {
    const item = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    return item &&
      typeof item.name === 'string' &&
      Object.hasOwn(colors, item.color)
      ? item
      : null;
  } catch {
    return null;
  }
}
export function steamId(link: string) {
  try {
    const url = new URL(link);
    return url.origin === 'https://store.steampowered.com' &&
      !url.username &&
      !url.password
      ? (url.pathname.match(/^\/app\/([1-9]\d*)(?:\/|$)/)?.[1] ?? null)
      : null;
  } catch {
    return null;
  }
}

export function deleteSpace() {
  for (const entry of Object.keys(sessionStorage)) {
    if (
      entry.startsWith('pb-ui-local/') ||
      entry.startsWith('pb-ui-/spaces/local/') ||
      ['pb-ui-localtemplates', 'pb-ui-localblocks'].includes(entry)
    )
      sessionStorage.removeItem(entry);
  }
  sessionStorage.removeItem(key);
}
