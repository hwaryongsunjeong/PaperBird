'use client';
import Link from 'next/link';
import styled from '@emotion/styled';
import { useState } from 'react';
import { pages, implemented, responsive, references } from './catalog';
const Page = styled.main`
  max-width: 1040px;
  margin: auto;
  padding: clamp(20px, 5vw, 64px);
  h1 {
    font-size: 32px;
    margin-bottom: 4px;
  }
  header p {
    margin: 0 0 28px;
    color: var(--pb-text-muted);
  }
  input {
    width: 100%;
    padding: 12px 16px;
    border: 1px solid var(--pb-border);
    border-radius: 12px;
    margin-bottom: 20px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }
  th,
  td {
    padding: 13px 8px;
    border-bottom: 1px solid var(--pb-border);
  }
  th {
    font-size: 12px;
    color: var(--pb-text-muted);
  }
  small {
    display: block;
    color: var(--pb-text-muted);
  }
  a {
    color: var(--pb-brand);
    overflow-wrap: anywhere;
  }
  span {
    white-space: nowrap;
    font-size: 13px;
  }
  @media (max-width: 620px) {
    table,
    tbody,
    tr,
    td {
      display: block;
    }
    thead {
      display: none;
    }
    tr {
      padding: 14px 0;
      border-bottom: 1px solid var(--pb-border);
    }
    td {
      padding: 2px;
      border: 0;
    }
    td:nth-last-child(-n + 2) {
      display: inline-block;
      margin-right: 12px;
    }
    td[data-label]::before {
      content: attr(data-label) ' · ';
      color: var(--pb-text-muted);
      font-size: 12px;
    }
  }
`;
export default function Directory() {
  const [query, setQuery] = useState('');
  return (
    <Page>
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
    </Page>
  );
}
