'use client';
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
    <div className="tabs">
      {items.map((t) => (
        <button key={t} aria-pressed={value === t} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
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
