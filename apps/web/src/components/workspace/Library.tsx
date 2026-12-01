'use client';
import { Button } from '../ui/button';
import { useStored } from './useStored';
import { GalleryCard } from './GalleryCard';
import { ArrowRight, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Tabs, Workspace } from './UI';
import {
  findTemplate,
  templateId,
  templateSearchText,
} from './templateCatalog';
import { blockGroups, blocks, templateCatalog } from './fixtures';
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
  const [tab, setTab] = useState(template ? 'All' : '전체');
  const [chosen, select] = useState(
    template ? (findTemplate(initialQuery)?.id ?? '') : '',
  );
  const [stars, setStars] = useStored<string[]>(space + kind, []);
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
      return starIds.includes(id) || (template && !!customTemplate(custom, id));
    if (selected === 'Popular') return (findTemplate(id)?.uses ?? 0) >= 20;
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
            customTemplate(custom, id)?.name,
            customTemplate(custom, id)?.description,
          ].join(' ')
        : id
      )
        .toLocaleLowerCase()
        .includes(query) && inTab(id, tab),
  );
  const trigger = useRef<HTMLElement | null>(null);
  const chosenIndex = filtered.indexOf(chosen);
  const toggleStar = (id: string) =>
    setStars(
      starIds.includes(id)
        ? starIds.filter((value) => value !== id)
        : [...starIds, id],
    );
  function choose(id: string) {
    trigger.current = document.activeElement as HTMLElement;
    select(id);
  }
  function closePreview() {
    select('');
    trigger.current?.focus();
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
    ? ['All', 'My Templates', 'Popular']
    : ['전체', '패널', '작업·상태', '표·레이아웃', '텍스트', '별표'];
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
              className="border-0 bg-transparent"
              aria-label="검색"
              placeholder={template ? '템플릿 이름 검색' : '블록 이름 검색'}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                select('');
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
            setQ('');
            setTab('All');
            select(item.id);
            return true;
          }}
        />
      )}
      {template && (
        <section className="panel templateBanner libraryBanner">
          <h2>오목이에게 어떤 글이 필요한지 말해 보세요</h2>
          <Link className="primary button" href={base + '/omok'}>
            요청하기 <ArrowRight size={16} />
          </Link>
        </section>
      )}
      <div className="toolbar libraryFilters">
        <Tabs
          items={tabs}
          value={tab}
          onChange={(value) => {
            setTab(value);
            select('');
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
        <div className={template ? 'gallery templates' : 'gallery blocks'}>
          {filtered.map((id) => (
            <GalleryCard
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
              <Plus size={24} />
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
            key={chosen}
            name={nameOf(chosen)}
            description={
              chosenCustom?.description ||
              (template
                ? `${findTemplate(chosen)?.kind ?? nameOf(chosen)}에 필요한 항목을 정리한 양식이에요. 내용을 확인하고 새 문서를 시작하세요.`
                : `${nameOf(chosen)} 블록을 문서에 추가하고 내용에 맞게 편집하세요.`)
            }
            content={
              template
                ? libraryContent(chosen, custom)
                : documentContent(blockContent(chosen))
            }
            template={template}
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
