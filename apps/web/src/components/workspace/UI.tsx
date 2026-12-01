'use client';
import styled from '@emotion/styled';
import { Bell, Search, Bird, Menu as MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { Menu } from './Menu';
export const Surface = styled.div`
  min-height: 100dvh;
  background: var(--pb-bg-app);
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr) 66px;
  padding: 18px 0;
  gap: 12px;
  * {
    min-width: 0;
  }
  a {
    color: inherit;
  }
  h1 {
    font-size: 32px;
    line-height: 1.2;
    letter-spacing: -0.035em;
    margin: 12px 0 24px;
  }
  h2 {
    font-size: 19px;
  }
  h3 {
    font-size: 16px;
  }
  p {
    line-height: 1.65;
  }
  aside.sidebar {
    color: white;
    padding: 12px 16px;
  }
  .brand {
    font-size: 20px;
    font-weight: 800;
    margin: 0 0 24px;
  }
  nav {
    display: grid;
    gap: 4px;
  }
  nav a,
  .rail a {
    padding: 8px 12px;
    text-decoration: none;
    border-radius: 10px;
  }
  nav a:hover {
    background: var(--pb-surface-rail);
  }
  .sidebar small {
    display: block;
    color: #ccc;
    margin: 20px 0 8px;
  }
  main {
    background: white;
    border-radius: 18px;
    padding: clamp(18px, 2.2vw, 40px);
    overflow-wrap: anywhere;
  }
  .rail {
    display: flex;
    flex-direction: column;
    gap: 10px;
    color: white;
  }
  .rail a {
    background: var(--pb-surface-rail);
    text-align: center;
    margin-right: 8px;
  }
  .toolbar,
  .tabs,
  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin: 16px 0;
  }
  .actions {
    justify-content: flex-end;
  }
  .tabs button[aria-pressed='true'] {
    background: var(--pb-text-primary);
    color: white;
  }
  button,
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 38px;
    padding: 7px 14px;
    border: 1px solid var(--pb-border);
    border-radius: 10px;
    background: white;
    color: var(--pb-text-primary);
    font: inherit;
    cursor: pointer;
    text-decoration: none;
  }
  button:hover,
  .button:hover {
    background: var(--pb-surface-muted);
  }
  button:disabled {
    opacity: 0.48;
    cursor: default;
  }
  .primary,
  .primary:hover {
    background: var(--pb-brand);
    color: white;
    border-color: var(--pb-brand);
  }
  input:not([type='checkbox']):not([type='radio']),
  select,
  textarea {
    font: inherit;
    max-width: 100%;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--pb-border);
    background: white;
    color: inherit;
  }
  textarea {
    width: 100%;
    min-height: 110px;
    resize: vertical;
  }
  input[type='checkbox'] {
    accent-color: var(--pb-brand);
  }
  label.field {
    display: grid;
    gap: 6px;
    margin: 14px 0;
    font-weight: 600;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
    gap: 16px;
  }
  .card,
  .panel,
  article.paper {
    border: 1px solid var(--pb-border);
    border-radius: 14px;
    padding: 20px;
    background: white;
  }
  .card {
    display: grid;
    align-content: start;
    text-align: left;
    justify-content: stretch;
    gap: 8px;
  }
  .card h3,
  .card p {
    margin: 0;
  }
  .muted,
  small {
    color: var(--pb-text-muted);
  }
  .chip {
    width: fit-content;
    background: var(--pb-brand-soft);
    color: var(--pb-brand);
    border-radius: 999px;
    font-size: 12px;
    padding: 3px 10px;
    font-weight: 600;
  }
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(280px, 32%);
    gap: 20px;
    align-items: start;
  }
  .stack {
    display: grid;
    gap: 12px;
  }
  .list {
    list-style: none;
    padding: 0;
  }
  .list li {
    padding: 12px 0;
    border-bottom: 1px solid var(--pb-border-subtle);
  }
  .scroll {
    max-width: 100%;
    overflow: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }
  td,
  th {
    padding: 12px 8px;
    border-bottom: 1px solid var(--pb-border-subtle);
  }
  th {
    font-size: 12px;
    color: var(--pb-text-muted);
  }
  .paper {
    min-height: 340px;
    white-space: pre-wrap;
  }
  .bar {
    display: block;
    height: 10px;
    background: var(--pb-positive);
    border-radius: 4px;
  }
  dialog {
    width: min(480px, 90vw);
    border: 0;
    border-radius: 18px;
    padding: 28px;
    box-shadow: var(--pb-modal-shadow);
    color: var(--pb-text-primary);
  }
  dialog::backdrop {
    background: var(--pb-overlay);
  }
  dialog nav a:hover {
    background: var(--pb-surface-muted);
  }
  .mobileMenu {
    display: none;
  }
  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 8px;
    aside.sidebar,
    .rail {
      display: none;
    }
    .mobileMenu {
      display: inline-flex;
    }
    .split {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 600px) {
    h1 {
      font-size: 26px;
    }
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .panel,
    .card,
    article.paper {
      padding: 14px;
    }
  }
  @media print {
    display: block;
    background: white;
    padding: 0;
    aside.sidebar,
    .rail,
    .mobileMenu,
    .actions,
    .tabs,
    dialog {
      display: none !important;
    }
    main {
      padding: 0;
    }
  }
`;
export function Workspace({
  title,
  children,
  space = 'demo',
}: {
  title: string;
  children: ReactNode;
  space?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <Surface>
      <aside className="sidebar">
        <p className="brand">PaperBird</p>
        <small>테트리스RPG · 스페이스</small>
        <Menu space={space} />
      </aside>
      <main>
        <button className="mobileMenu" onClick={() => ref.current?.showModal()}>
          <MenuIcon size={18} /> 메뉴
        </button>
        <dialog ref={ref}>
          <Menu space={space} />
          <button onClick={() => ref.current?.close()}>닫기</button>
        </dialog>
        <h1>{title}</h1>
        {children}
      </main>
      <aside className="rail">
        <Link aria-label="알림" href="/notifications">
          <Bell size={18} />
        </Link>
        <Link aria-label="오목이" href={'/spaces/' + space + '/omok'}>
          <Bird size={18} />
        </Link>
        <Link aria-label="검색" href="/search">
          <Search size={18} />
        </Link>
      </aside>
    </Surface>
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
