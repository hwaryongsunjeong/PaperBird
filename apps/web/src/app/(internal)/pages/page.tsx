'use client';
import Link from 'next/link';

import { useState } from 'react';
import { pages, implemented, responsive, references } from './catalog';

export default function Directory() {
  const [query, setQuery] = useState('');
  return (
    <main className="pb-pages-page-page">
      <header>
        <h1>페이지 현황</h1>
        <p>
          전체 {pages.length}개 · 화면 구현 {implemented.size}개 · MO·반응형
          확인 {responsive.size}개
        </p>
      </header>
      <input
        type="search"
        aria-label="페이지 검색"
        placeholder="페이지 이름 또는 URL 검색"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <table>
        <thead>
          <tr>
            {[
              '페이지 이름',
              'URL',
              '현재 상태',
              'MO·반응형',
              '디자인 시안',
            ].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pages
            .filter((row) =>
              row.join(' ').toLowerCase().includes(query.trim().toLowerCase()),
            )
            .map(([group, name, url]) => (
              <tr key={url}>
                <td>
                  <small>{group}</small>
                  <b>{name}</b>
                </td>
                <td>
                  {implemented.has(url) ? <Link href={url}>{url}</Link> : url}
                </td>
                <td data-label="상태">
                  <span>{implemented.has(url) ? '화면 구현' : '예정'}</span>
                </td>
                <td data-label="MO·반응형">
                  <span>{responsive.has(url) ? '완료' : '예정'}</span>
                </td>
                <td data-label="시안">
                  {references[url] ? (
                    <a
                      href={'/design-reference/' + references[url] + '.webp'}
                      target="_blank"
                      rel="noreferrer"
                    >
                      원본 보기
                    </a>
                  ) : (
                    '별도 시안 없음'
                  )}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </main>
  );
}
