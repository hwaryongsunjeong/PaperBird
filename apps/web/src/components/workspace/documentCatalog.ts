import { documents, sampleIds } from '../home/sample';
import { useSyncExternalStore } from 'react';
import { subscribe } from './useStored';

export function decodeDocumentId(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
export function seedDocuments(space: string) {
  return documents
    .filter((row) => sampleIds[row[2]] === space)
    .map((row) => ({
      id: row[0] as string,
      title: row[0] as string,
      status: row[5] === '작성 중' ? '작성한 문서' : (row[5] as string),
    }));
}
function storedDocuments(space: string) {
  const prefix = 'pb-ui-' + space + '/docs/';
  try {
    return JSON.stringify(
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith(prefix))
        .sort(
          (a, b) =>
            Number(a === decodeDocumentId(a)) -
            Number(b === decodeDocumentId(b)),
        )
        .flatMap((key) => {
          try {
            const item = JSON.parse(sessionStorage.getItem(key) || 'null');
            return typeof item?.title === 'string' &&
              typeof item?.status === 'string'
              ? [
                  {
                    id: decodeDocumentId(key.slice(prefix.length)),
                    title: item.title,
                    status: item.status,
                  },
                ]
              : [];
          } catch {
            return [];
          }
        }),
    );
  } catch {
    return '[]';
  }
}
export function useBoardDocuments(space: string) {
  const rows = new Map(seedDocuments(space).map((doc) => [doc.id, doc]));
  const raw = useSyncExternalStore(
    subscribe,
    () => storedDocuments(space),
    () => '[]',
  );
  for (const doc of JSON.parse(raw) as ReturnType<typeof seedDocuments>)
    rows.set(doc.id, doc);
  return Array.from(rows.values());
}
