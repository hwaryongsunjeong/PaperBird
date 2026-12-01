'use client';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { useServerInsertedHTML } from 'next/navigation';
import { useState, type ReactNode } from 'react';
export function StyleRegistry({ children }: { children: ReactNode }) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: 'pb' });
    cache.compat = true;
    const insert = cache.insert;
    let names: string[] = [];
    cache.insert = (...args) => {
      const name = args[1].name;
      if (cache.inserted[name] === undefined) names.push(name);
      return insert(...args);
    };
    return {
      cache,
      flush() {
        const batch = names;
        names = [];
        return batch;
      },
    };
  });
  useServerInsertedHTML(() => {
    const names = flush();
    if (!names.length) return null;
    return (
      <style
        data-emotion={[cache.key, ...names].join(' ')}
        dangerouslySetInnerHTML={{
          __html: names.map((name) => cache.inserted[name]).join(''),
        }}
      />
    );
  });
  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
