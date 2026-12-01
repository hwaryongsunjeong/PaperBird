'use client';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { useStored } from './useStored';
import { GalleryCard } from './GalleryCard';
import { Star } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Tabs, Workspace } from './UI';
import {
  findTemplate,
  templateId,
  templateSearchText,
} from './templateCatalog';
import { blockGroups, blocks, templateCatalog } from './fixtures';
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
  const [dialogOpen, setDialogOpen] = useState(false);
  const template = kind === 'templates',
    items = template
      ? [...templateCatalog.map((item) => item.id), ...custom]
      : blocks;
  const [q, setQ] = useState(
      template
        ? (findTemplate(initialQuery)?.name ?? initialQuery)
        : initialQuery,
    ),
    [tab, setTab] = useState(template ? 'All' : '전체'),
    [chosen, select] = useState(
      template ? (findTemplate(initialQuery)?.id ?? '') : '',
    ),
    [stars, setStars] = useStored<string[]>(space + kind, []);
  const starIds = template ? stars.map(templateId) : stars;
  const chosenName = template ? (findTemplate(chosen)?.name ?? chosen) : chosen;
  const query = q.trim().replace(/\s*템플릿$/, '');
  const nameTaken = (name: string) =>
    custom.includes(name) || !!findTemplate(name);
  const filtered = items.filter(
    (item, i) =>
      (template ? templateSearchText(item) : item).includes(query) &&
      (tab === 'My Templates' || tab === '별표'
        ? starIds.includes(item) || (template && custom.includes(item))
        : tab === 'Popular'
          ? (findTemplate(item)?.uses ?? 0) >= 20
          : template || tab === '전체' || blockGroups[i] === tab),
  );
  return (
    <Workspace title={template ? '템플릿' : '블록'} space={space}>
      <div className="libraryHead">
        <p>
          {template
            ? '양식을 고르면 오른쪽에서 미리 볼 수 있어요'
            : '블록을 고르면 오른쪽에서 미리 볼 수 있어요'}
        </p>
        <div>
          {' '}
          <input
            aria-label="검색"
            placeholder={template ? '템플릿 이름 검색' : '블록 이름 검색'}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {template && (
            <Button variant="outline" onClick={() => setDialogOpen(true)}>
              ＋ 새 템플릿
            </Button>
          )}
        </div>
      </div>
      <WorkspaceDialog
        title="새 템플릿"
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = newName.trim();
            if (!name || nameTaken(name)) return;
            if (!saveCustom([...custom, name])) return;
            setNewName('');
            setTab('All');
            setQ('');
            select(name);
            setDialogOpen(false);
          }}
        >
          <label className="field">
            템플릿 이름
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </label>
          <div className="actions">
            <Button
              variant="outline"
              type="button"
              onClick={() => setDialogOpen(false)}
            >
              취소
            </Button>
            <Button disabled={!newName.trim() || nameTaken(newName.trim())}>
              만들기
            </Button>
          </div>
        </form>
      </WorkspaceDialog>
      {template && (
        <section
          className="panel templateBanner"
          style={{
            background:
              "linear-gradient(90deg,#fff8ee 5%,transparent 85%),url('/images/templates-banner.webp') center 57%/cover",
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
              : ['전체', '패널', '작업·상태', '표·레이아웃', '텍스트', '별표']
          }
          value={tab}
          onChange={setTab}
        />
      </div>
      <div className={chosen ? 'split' : ''}>
        <div className={template ? 'gallery templates' : 'gallery blocks'}>
          {filtered.map((n) => (
            <GalleryCard
              name={template ? (findTemplate(n)?.name ?? n) : n}
              template={template}
              index={items.indexOf(n)}
              key={n}
              choose={() => select(n)}
            />
          ))}
          {template && !q && tab === 'All' && (
            <Button
              variant="outline"
              className="newTemplate"
              onClick={() => setDialogOpen(true)}
            >
              ＋<br />새 템플릿 만들기
            </Button>
          )}
          {!filtered.length && <p>검색 결과가 없어요.</p>}
        </div>
        {chosen && (
          <aside className="panel">
            <div className="actions">
              <Button variant="outline" onClick={() => select('')}>
                닫기
              </Button>
            </div>
            <h2>{chosenName}</h2>
            <p>{chosenName} 내용을 문서에 추가해요.</p>
            <div className="toolbar">
              <Button
                variant="outline"
                aria-pressed={starIds.includes(chosen)}
                onClick={() => {
                  const next = starIds.includes(chosen)
                    ? starIds.filter((x) => x !== chosen)
                    : [...starIds, chosen];
                  setStars(next);
                }}
              >
                <Star
                  size={16}
                  fill={starIds.includes(chosen) ? 'currentColor' : 'none'}
                />{' '}
                별표
              </Button>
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
