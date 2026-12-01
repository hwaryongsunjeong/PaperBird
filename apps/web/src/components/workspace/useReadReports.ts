import { useEffect } from 'react';
import { useStored } from './useStored';

export function useReadReports(space: string, openedId?: string) {
  const [read, persist] = useStored<string[]>(space + '/read-reports', []);
  useEffect(() => {
    if (openedId && !read.includes(openedId)) persist([...read, openedId]);
  }, [openedId, read, persist]);
  return read;
}
