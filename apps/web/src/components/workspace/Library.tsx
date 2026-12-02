'use client';
import { findIndustryTemplate } from './industryTemplates';
import { Button } from '../ui/button';
import { useStored } from './useStored';
import { GalleryCard } from './GalleryCard';
import { ArrowRight, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Tabs, Workspace } from './UI';
import {
  findTemplate,
  templateId,
  templateSearchText,
} from './templateCatalog';
import { blockGroups, blockSamples, blocks, templateCatalog } from './fixtures';
import { useCustomTemplates } from './useCustomTemplates';
import {
  customTemplate,
  libraryContent,
  type CustomTemplate,
} from './customTemplates';
import { TemplateEditorDialog } from './TemplateEditorDialog';
import { LibraryPreview } from './LibraryPreview';
import { blockContent, documentContent } from './editorContent';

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
  const template = kind === 'templates';
  const [custom, saveCustom] = useCustomTemplates(space);
  const [draft, setDraft] = useState<CustomTemplate | null>(null);
  const [q, setQ] = useState(
    template
      ? (findTemplate(initialQuery)?.name ?? initialQuery)
      : initialQuery,
  );
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(search), 200);
    return () => window.clearTimeout(timer);
  }, [search]);
  const [tab, setTab] = useState(template ? 'All' : '전체');
  const [chosen, select] = useState(
    template ? (findTemplate(initialQuery)?.id ?? '') : '',
  );
  const [initialSelection, setInitialSelection] = useState(initialQuery);
  const initialCustom = template
    ? customTemplate(custom, initialSelection)
    : undefined;
  // Browser storage hydrates after SSR; resolve deep links by stable custom ID.
  if (initialCustom) {
    setInitialSelection('');
    setQ(initialCustom.name);
    setSearch(initialCustom.name);
    select(initialCustom.id);
  }
  const [stars, setStars] = useStored<string[]>(
    space + kind,
    space === 'demo' ? (template ? ['weekly-report'] : ['체크리스트']) : [],
  );
  const starIds = template
    ? stars.map(
        (value) => customTemplate(custom, value)?.id ?? templateId(value),
      )
    : stars;
  const items = template
    ? [
        ...templateCatalog.map((item) => item.id),
        ...custom.map((item) => item.id),
      ]
    : blocks;
  const chosenCustom = customTemplate(custom, chosen);
  const nameOf = (id: string) =>
    template
      ? (customTemplate(custom, id)?.name ?? findTemplate(id)?.name ?? id)
      : id;
  const query = q
    .trim()
    .replace(/\s*템플릿$/, '')
    .toLocaleLowerCase();
  const inTab = (id: string, selected: string) => {
    if (selected === 'My Templates' || selected === '별표')
      return (
        starIds.includes(id) ||
        (template &&
          (!!customTemplate(custom, id) ||
            (space === 'demo' && findTemplate(id)?.author === '이승열')))
      );
    if (selected === 'Popular') return (findTemplate(id)?.uses ?? 0) >= 20;
    if (template && !['All', 'My Templates', 'Popular'].includes(selected))
      return (findIndustryTemplate(id)?.category ?? '공통 업무') === selected;
    return (
      template ||
      selected === '전체' ||
      blockGroups[blocks.indexOf(id)] === selected
    );
  };
  const filtered = items.filter(
    (id) =>
      (template
        ? [
            templateSearchText(id),
            customTemplate(custom, id)?.id,
            customTemplate(custom, id)?.name,
            customTemplate(custom, id)?.description,
          ].join(' ')
        : [id, blockSamples[blocks.indexOf(id)]].join(' ')
      )
        .toLocaleLowerCase()
        .includes(query) && inTab(id, tab),
  );
  const gallery = useRef<HTMLDivElement>(null);
  const filters = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const previousSelection = useRef(chosen);
  const focusSelection = useCallback((id: string) => {
    const card = gallery.current?.querySelector<HTMLElement>(
      '[data-library-id="' + CSS.escape(id) + '"]',
    );
    const filter = filters.current?.querySelector<HTMLElement>(
      '[role="tab"][data-state="active"]',
    );
    (card ?? filter ?? searchInput.current)?.focus({ preventScroll: true });
  }, []);
  // A filter only clears the selection when its card actually leaves the list.
  if (chosen && !filtered.includes(chosen)) select('');
  useLayoutEffect(() => {
    if (
      !chosen &&
      previousSelection.current &&
      document.activeElement === document.body
    )
      focusSelection(previousSelection.current);
    previousSelection.current = chosen;
  }, [chosen, focusSelection]);
  useEffect(() => {
    if (!chosen || draft) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      select('');
      focusSelection(chosen);
    };
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [chosen, draft, focusSelection]);
  const chosenIndex = filtered.indexOf(chosen);
  const toggleStar = (id: string) =>
    setStars(
      starIds.includes(id)
        ? starIds.filter((value) => value !== id)
        : [...starIds, id],
    );
  function choose(id: string) {
    setInitialSelection('');
    select(chosen === id ? '' : id);
  }
  function closePreview() {
    select('');
    focusSelection(chosen);
  }
  function newTemplate() {
    setDraft({
      id: 'custom:' + crypto.randomUUID(),
      name: '',
      description: '',
      body: '',
      sections: undefined,
    });
  }
  const tabs = template
    ? [
        'All',
        'My Templates',
        'Popular',
        '게임 기획',
        '개발·QA',
        '라이브 운영',
        '공통 업무',
        '인사·운영',
      ]
    : [
        '전체',
        '패널',
        '작업·상태',
        '표·레이아웃',
        '텍스트',
        '게임 업무',
        '별표',
      ];
  return (
    <Workspace title={template ? '템플릿' : '블록'} space={space}>
      <div className="libraryHead">
        <p>
          {template
            ? '양식을 고르면 오른쪽에서 미리 볼 수 있어요'
            : '블록을 고르면 오른쪽에서 미리 볼 수 있어요'}
        </p>
        <div>
          <label className="librarySearch">
            <Search size={16} aria-hidden />
            <input
              ref={searchInput}
              className="border-0 bg-transparent"
              aria-label="검색"
              placeholder={template ? '템플릿 이름 검색' : '블록 이름 검색'}
              value={search}
              onChange={(e) => {
                setInitialSelection('');
                setSearch(e.target.value);
              }}
            />
          </label>
          {template && (
            <Button variant="outline" onClick={newTemplate}>
              <Plus size={16} />새 템플릿
            </Button>
          )}
        </div>
      </div>
      {draft && (
        <TemplateEditorDialog
          key={draft.id}
          initial={draft}
          onClose={() => setDraft(null)}
          nameTaken={(name) =>
            !!findTemplate(name) ||
            custom.some((item) => item.id !== draft.id && item.name === name)
          }
          onSave={(item) => {
            const next = [
              ...custom.filter((entry) => entry.id !== item.id),
              item,
            ];
            if (!saveCustom(next)) return false;
            setSearch('');
            setQ('');
            setTab('All');
            select(item.id);
            return true;
          }}
        />
      )}
      {template && (
        <Link
          className="panel templateBanner libraryBanner"
          href={base + '/omok'}
        >
          <h2>오목이에게 어떤 글이 필요한지 말해 보세요</h2>
          <span className="primary button">
            요청하기 <ArrowRight size={16} />
          </span>
        </Link>
      )}
      <div ref={filters} className="toolbar libraryFilters">
        <Tabs
          items={tabs}
          value={tab}
          onChange={(value) => {
            setInitialSelection('');
            setTab(value);
          }}
          label={(value) => (
            <>
              {value === '별표' ? '즐겨찾기' : value}{' '}
              <span className="libraryFilterCount">
                {items.filter((id) => inTab(id, value)).length}
              </span>
            </>
          )}
        />
      </div>
      <div className={chosen ? 'libraryLayout hasPreview' : 'libraryLayout'}>
        <div
          ref={gallery}
          className={template ? 'gallery templates' : 'gallery blocks'}
        >
          {filtered.map((id) => (
            <GalleryCard
              id={id}
              content={
                template
                  ? libraryContent(id, custom)
                  : documentContent(blockContent(id))
              }
              name={nameOf(id)}
              template={template}
              index={items.indexOf(id)}
              key={id}
              choose={() => choose(id)}
              selected={chosen === id}
              starred={starIds.includes(id)}
              toggleStar={() => toggleStar(id)}
            />
          ))}
          {template && !q && tab === 'All' && (
            <Button
              variant="outline"
              className="newTemplate h-full border-dashed shadow-none"
              onClick={newTemplate}
            >
              <span className="newTemplateIcon">
                <Plus size={20} />
              </span>
              <span>새 템플릿 만들기</span>
            </Button>
          )}
          {!filtered.length && (
            <div className="libraryEmpty">
              <p>{template ? '맞는 템플릿이 없어요' : '맞는 블록이 없어요'}</p>
              {template ? (
                <Link href={base + '/omok'}>
                  오목이에게 필요한 양식을 요청해 보세요{' '}
                  <ArrowRight size={16} />
                </Link>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setQ('');
                    setTab('전체');
                  }}
                >
                  전체 블록 보기
                </Button>
              )}
            </div>
          )}
        </div>
        {chosen && (
          <LibraryPreview
            name={nameOf(chosen)}
            label={
              template
                ? (findTemplate(chosen)?.label ?? '내 템플릿')
                : (blockGroups[blocks.indexOf(chosen)] ?? '블록')
            }
            author={
              template
                ? (findTemplate(chosen)?.author ?? '이승열')
                : 'PaperBird'
            }
            uses={
              template
                ? (findTemplate(chosen)?.uses ?? 0)
                : ([24, 12, 6, 9, 31, 44, 15, 38, 17, 8, 6, 4][
                    blocks.indexOf(chosen)
                  ] ?? 0)
            }
            color={template ? findTemplate(chosen)?.color : undefined}
            background={template ? findTemplate(chosen)?.background : undefined}
            description={
              chosenCustom?.description ||
              (template
                ? (findTemplate(chosen)?.description ??
                  '반복해서 사용할 문서 양식이에요.')
                : `${nameOf(chosen)} 블록을 문서에 추가하고 내용에 맞게 편집하세요.`)
            }
            content={
              template
                ? libraryContent(chosen, custom)
                : documentContent(blockContent(chosen))
            }
            template={template}
            disabledReason={
              template && findTemplate(chosen)?.usable === false
                ? '매주 금요일에 자동으로 만들어져요'
                : undefined
            }
            starred={starIds.includes(chosen)}
            toggleStar={() => toggleStar(chosen)}
            onClose={closePreview}
            previous={
              chosenIndex > 0
                ? () => select(filtered[chosenIndex - 1])
                : undefined
            }
            next={
              chosenIndex >= 0 && chosenIndex < filtered.length - 1
                ? () => select(filtered[chosenIndex + 1])
                : undefined
            }
            href={
              base +
              '/docs/new/edit?' +
              (template ? 'template' : 'block') +
              '=' +
              encodeURIComponent(chosen)
            }
            onEdit={chosenCustom ? () => setDraft(chosenCustom) : undefined}
          />
        )}
      </div>
    </Workspace>
  );
}
