'use client';
import { Tabs as TabRoot, TabsList, TabsTrigger } from '../ui/tabs';
import { Surface } from './styles';
import Link from 'next/link';
import { AppFrame } from '../home/AppFrame';
import { sampleIds, sampleSpaces } from '../home/sample';

import { useState, useEffect, type ReactNode } from 'react';

function StorageNotice() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const fail = () => setFailed(true),
      reset = () => setFailed(false);
    window.addEventListener('pb-save-error', fail);
    window.addEventListener('pb-storage', reset);
    return () => {
      window.removeEventListener('pb-save-error', fail);
      window.removeEventListener('pb-storage', reset);
    };
  }, []);
  return failed ? (
    <p role="alert">
      변경사항을 저장하지 못했어요. 브라우저 저장 공간을 확인하고 다시 시도해
      주세요.
    </p>
  ) : null;
}
export function Workspace({
  title,
  children,
  space = 'demo',
}: {
  title: string;
  children: ReactNode;
  space?: string;
}) {
  const selected = sampleSpaces[sampleIds.indexOf(space)];
  return (
    <AppFrame
      spaces={selected ? [selected] : []}
      base={'/spaces/' + encodeURIComponent(space)}
      sample={!!selected}
    >
      <Surface data-view={title}>
        {['블록', '템플릿', '구성원', '스페이스 설정'].includes(title) && (
          <Link
            className="bulletin"
            href={'/spaces/' + space + '/reports/week4'}
          >
            <strong>NEW</strong>
            {selected?.name} 유저 반응 보고서가 도착했어요{' '}
            <small>11월 4주　›</small>
          </Link>
        )}
        <h1>{title}</h1>
        <StorageNotice />
        {children}
      </Surface>
    </AppFrame>
  );
}
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <TabRoot value={value} onValueChange={onChange}>
      <TabsList className="tabs h-auto flex-wrap justify-start">
        {items.map((t) => (
          <TabsTrigger
            key={t}
            value={t}
            className="rounded-full px-4 text-sm data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:font-semibold"
          >
            {t}
          </TabsTrigger>
        ))}
      </TabsList>
    </TabRoot>
  );
}
export function Field({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      {name}
      {children}
    </label>
  );
}
