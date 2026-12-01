'use client';
import { useStored } from './useStored';
import { GalleryCard } from './GalleryCard';
import { Star } from 'lucide-react';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { Tabs, Workspace } from './UI';
import { blocks, templates } from './fixtures';
export function Library({
  base,
  space,
  kind,
  initialQuery,
}: {
  base: string;
  space: string;
  kind: 'templates' | 'blocks';
  initialQuery: string;
}) {
  const [custom, saveCustom] = useStored<string[]>(
      space + '/custom-templates',
      [],
    ),
    [newName, setNewName] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const template = kind === 'templates',
    items = template ? [...templates, ...custom] : blocks;
  const [q, setQ] = useState(initialQuery),
    [tab, setTab] = useState(template ? 'All' : '전체'),
    [chosen, select] = useState(''),
    [stars, setStars] = useStored<string[]>(space + kind, []);
  const filtered = items.filter(
    (n, i) =>
      n.includes(q) &&
      (tab === 'My Templates' || tab === '별표'
        ? stars.includes(n) || (template && custom.includes(n))
        : tab === 'Popular'
          ? 44 - i * 7 >= 20 && !custom.includes(n)
          : template ||
            tab === '전체' ||
            ['텍스트', '데이터', '구성'][i % 3] === tab),
  );
  return (
    <Workspace title={template ? '템플릿' : '블록'} space={space}>
      <div className="libraryHead">
        <p>
          {template
            ? '양식을 고르면 오목이에서 미리 볼 수 있어요'
            : '문서에 필요한 블록을 선택해 보세요'}
        </p>
        <div>
          {' '}
          <input
            aria-label="검색"
            placeholder="이름으로 검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {template && (
            <button onClick={() => dialog.current?.showModal()}>
              ＋ 새 템플릿
            </button>
          )}
        </div>
      </div>
      <dialog ref={dialog}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = newName.trim();
            if (!name || items.includes(name)) return;
            if (!saveCustom([...custom, name])) return;
            setNewName('');
            setTab('All');
            setQ('');
            select(name);
            dialog.current?.close();
          }}
        >
          <h2>새 템플릿</h2>
          <label className="field">
            템플릿 이름
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </label>
          <div className="actions">
            <button type="button" onClick={() => dialog.current?.close()}>
              취소
            </button>
            <button
              className="primary"
              disabled={!newName.trim() || items.includes(newName.trim())}
            >
              만들기
            </button>
          </div>
        </form>
      </dialog>
      {template && (
        <section
          className="panel"
          style={{
            background:
              "linear-gradient(90deg,#fff8ee 5%,transparent 85%),url('/images/templates-banner.webp') center/cover",
            padding: 'clamp(20px,3vw,48px)',
          }}
        >
          <h2>오목이에게 어떤 글이 필요한지 말해 보세요</h2>
          <Link className="primary button" href={base + '/omok'}>
            요청하기
          </Link>
        </section>
      )}
      <div className="toolbar">
        <Tabs
          items={
            template
              ? ['All', 'My Templates', 'Popular']
              : ['전체', '텍스트', '데이터', '구성', '별표']
          }
          value={tab}
          onChange={setTab}
        />
      </div>
      <div className={chosen ? 'split' : ''}>
        <div className={template ? 'gallery templates' : 'gallery blocks'}>
          {filtered.map((n) => (
            <GalleryCard
              name={n}
              template={template}
              index={items.indexOf(n)}
              key={n}
              choose={() => select(n)}
            />
          ))}
          {template && !q && tab === 'All' && (
            <button
              className="newTemplate"
              onClick={() => dialog.current?.showModal()}
            >
              ＋<br />새 템플릿 만들기
            </button>
          )}
          {!filtered.length && <p>검색 결과가 없어요.</p>}
        </div>
        {chosen && (
          <aside className="panel">
            <div className="actions">
              <button onClick={() => select('')}>닫기</button>
            </div>
            <h2>{chosen}</h2>
            <p>{chosen} 내용을 문서에 추가해요.</p>
            <div className="toolbar">
              <button
                aria-pressed={stars.includes(chosen)}
                onClick={() => {
                  const next = stars.includes(chosen)
                    ? stars.filter((x) => x !== chosen)
                    : [...stars, chosen];
                  setStars(next);
                }}
              >
                <Star
                  size={16}
                  fill={stars.includes(chosen) ? 'currentColor' : 'none'}
                />{' '}
                별표
              </button>
              <Link
                className="button primary"
                href={
                  base +
                  '/docs/new/edit?' +
                  (template ? 'template' : 'block') +
                  '=' +
                  encodeURIComponent(chosen)
                }
              >
                {template ? '사용' : '템플릿 사용'}
              </Link>
            </div>
          </aside>
        )}
      </div>
    </Workspace>
  );
}
