import { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  X,
  Star,
  File,
  Info,
  FileText,
  CircleCheck,
  TriangleAlert,
  Tag,
  ListChecks,
  Diamond,
  Table2,
  Columns2,
  ChevronRight,
  Quote,
  Code,
  Check,
} from 'lucide-react';
import { Tabs } from './UI';
import { Button } from '../ui/button';
import { WorkspaceDialog } from './WorkspaceDialog';
import { UserAvatar } from '../UserAvatar';
import { useStored } from './useStored';
import { templateCatalog, templateId } from './templateCatalog';
import { blocks } from './fixtures';
import { libraryContent, type CustomTemplate } from './customTemplates';
import type { Doc } from './useDocument';

type Member = { name: string; role: string };
const initialMembers: Member[] = [
  { name: '이승열', role: '임원' },
  { name: '라온 관리자', role: '관리자' },
  { name: '김도윤', role: '팀장' },
  { name: '정하린', role: '팀장' },
  { name: '박지우', role: '팀장' },
  { name: '안지호', role: '직원' },
  { name: '이세준', role: '직원' },
  { name: '정유나', role: '직원' },
  { name: '김민재', role: '직원' },
];
const blockIcons = [
  Info,
  FileText,
  CircleCheck,
  TriangleAlert,
  Tag,
  ListChecks,
  Diamond,
  Table2,
  Columns2,
  ChevronRight,
  Quote,
  Code,
];

export function EditorSidebar({
  base,
  space,
  doc,
  update,
  custom,
  tab,
  setTab,
  applyTemplate,
  insertBlock,
  initialPreview = '',
}: {
  base: string;
  space: string;
  doc: Doc;
  update: (change: Partial<Doc>) => boolean;
  custom: CustomTemplate[];
  tab: string;
  setTab: (value: string) => void;
  applyTemplate: (id: string) => void;
  insertBlock: (name: string) => void;
  initialPreview?: string;
}) {
  const [members] = useStored<Member[]>(base + '/members', initialMembers);
  const [stars] = useStored<string[]>(
    space + 'templates',
    space === 'demo' ? ['weekly-report'] : [],
  );
  const starIds = stars.map(templateId);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [preview, setPreview] = useState(initialPreview);
  const [personPicker, setPersonPicker] = useState<'reviewer' | 'cc' | null>(
    null,
  );
  const [personDraft, setPersonDraft] = useState<string[]>([]);
  const [personQuery, setPersonQuery] = useState('');
  const choices =
    personPicker === 'reviewer'
      ? members.filter((m) => m.role === '팀장')
      : members;
  const items = [
    ...templateCatalog.map((item) => ({ ...item, custom: false })),
    ...custom.map((item) => ({
      ...item,
      kind: '내 템플릿',
      label: '내 템플릿',
      uses: 0,
      author: '이승열',
      color: '#6E44E0',
      background: '#F1ECFE',
      usable: true,
      custom: true,
      previewSections:
        item.sections?.map((s) => s.heading).filter(Boolean) ?? [],
    })),
  ];
  const matchesFilter = (item: (typeof items)[number], value: string) =>
    value === 'My Templates'
      ? item.custom ||
        starIds.includes(item.id) ||
        (space === 'demo' && item.author === '이승열')
      : value === 'Popular'
        ? item.uses >= 20
        : value === '별표 표시'
          ? starIds.includes(item.id)
          : true;
  const filtered = items.filter(
    (item) =>
      item.name
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()) &&
      matchesFilter(item, filter),
  );
  const groups = [...new Set(filtered.map((item) => item.label))];
  const selectedPreview = items.find(
    (item) => item.id === preview || item.name === preview,
  );
  const openPeople = (kind: 'reviewer' | 'cc') => {
    setPersonDraft(
      kind === 'reviewer' ? (doc.reviewer ? [doc.reviewer] : []) : [...doc.cc],
    );
    setPersonQuery('');
    setPersonPicker(kind);
  };
  return (
    <>
      <Tabs
        items={['문서 정보', '템플릿', '블록']}
        value={tab}
        onChange={(value) => {
          setTab(value);
          setQuery('');
          setPreview('');
        }}
      >
        <div className="writeSidebarContent">
          {tab === '문서 정보' ? (
            <>
              <fieldset className="writePriority">
                <legend>우선순위</legend>
                {['높음', '보통', '낮음'].map((rank, i) => (
                  <label key={rank}>
                    <input
                      type="radio"
                      name="priority"
                      checked={doc.priority === rank}
                      onChange={() => update({ priority: rank })}
                    />
                    <Diamond
                      size={11}
                      fill="currentColor"
                      style={{ color: ['#F04452', '#F5B301', '#24A875'][i] }}
                    />
                    {rank}
                  </label>
                ))}
              </fieldset>
              {(['reviewer', 'cc'] as const).map((kind) => (
                <section className="writePeopleField" key={kind}>
                  <h3>
                    {kind === 'reviewer'
                      ? '리뷰어 · 팀장 1명'
                      : '참조자 · 댓글 가능'}
                  </h3>
                  <div className="writePeopleChips">
                    {(kind === 'reviewer'
                      ? doc.reviewer
                        ? [doc.reviewer]
                        : []
                      : doc.cc
                    ).map((name) => (
                      <span className="writePersonChip" key={name}>
                        <UserAvatar name={name} size="group" />
                        {name}
                        <button
                          type="button"
                          aria-label={
                            name +
                            (kind === 'reviewer'
                              ? ' 리뷰어 제거'
                              : ' 참조자 제거')
                          }
                          onClick={() =>
                            update(
                              kind === 'reviewer'
                                ? { reviewer: '' }
                                : { cc: doc.cc.filter((n) => n !== name) },
                            )
                          }
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      className="writeAddPerson"
                      aria-label={
                        kind === 'reviewer' ? '리뷰어 추가' : '참조자 추가'
                      }
                      onClick={() => openPeople(kind)}
                    >
                      <Plus size={12} />
                      추가
                    </button>
                  </div>
                </section>
              ))}
            </>
          ) : (
            <>
              <label className="writeItemSearch">
                <Search size={15} />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPreview('');
                  }}
                  aria-label={tab === '템플릿' ? '템플릿 검색' : '블록 검색'}
                  placeholder={tab === '템플릿' ? '템플릿 검색' : '블록 검색'}
                />
              </label>
              {tab === '템플릿' ? (
                <>
                  <div
                    className="writeTemplateFilters"
                    role="group"
                    aria-label="템플릿 필터"
                  >
                    {['My Templates', 'Popular', '별표 표시'].map((value) => (
                      <button
                        type="button"
                        key={value}
                        aria-pressed={filter === value}
                        onClick={() => {
                          setFilter(filter === value ? '' : value);
                          setPreview('');
                        }}
                        onKeyDown={(e) => {
                          if (!['ArrowLeft', 'ArrowRight'].includes(e.key))
                            return;
                          e.preventDefault();
                          const buttons = Array.from(
                            e.currentTarget.parentElement!.querySelectorAll(
                              'button',
                            ),
                          );
                          buttons[
                            (buttons.indexOf(e.currentTarget) +
                              (e.key === 'ArrowRight' ? 1 : -1) +
                              buttons.length) %
                              buttons.length
                          ].focus();
                        }}
                      >
                        {value === '별표 표시' && (
                          <Star size={12} fill="#F5B301" color="#F5B301" />
                        )}
                        {value}
                        <span>
                          {
                            items.filter((item) => matchesFilter(item, value))
                              .length
                          }
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="writePanelHint">
                    <strong>{filtered.length}</strong>개의 템플릿을 라벨
                    기준으로 보여주고 있어요.
                  </p>
                  <div className="writeTemplateGroups">
                    {groups.map((group) => {
                      const entries = filtered.filter(
                        (item) => item.label === group,
                      );
                      return (
                        <section key={group}>
                          <h3>
                            <span
                              className="writeTemplateLabel"
                              style={{
                                color: entries[0].color,
                                background: entries[0].background,
                              }}
                            >
                              {group}
                            </span>
                            <small>{entries.length}</small>
                          </h3>
                          {entries.map((item) => (
                            <button
                              type="button"
                              key={item.id}
                              className="writeTemplateRow"
                              disabled={item.usable === false}
                              title={
                                item.usable === false
                                  ? '매주 금요일에 자동으로 만들어져요'
                                  : undefined
                              }
                              onMouseEnter={() => setPreview(item.id)}
                              onMouseLeave={() => setPreview('')}
                              onFocus={() => setPreview(item.id)}
                              onBlur={() => setPreview('')}
                              onClick={() => {
                                setPreview('');
                                applyTemplate(item.id);
                              }}
                            >
                              <span
                                className="writeTemplateIcon"
                                style={{
                                  color: item.color,
                                  background: item.background,
                                }}
                              >
                                <File size={17} />
                              </span>
                              <span>
                                <strong>{item.name}</strong>
                                <small>{item.description}</small>
                              </span>
                              {doc.templateId === item.id ? (
                                <span className="writeApplied">적용됨</span>
                              ) : starIds.includes(item.id) ? (
                                <Star
                                  size={14}
                                  fill="#F5B301"
                                  color="#F5B301"
                                />
                              ) : null}
                            </button>
                          ))}
                        </section>
                      );
                    })}
                    {!filtered.length && (
                      <p className="writePanelHint">맞는 템플릿이 없어요</p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="writePanelHint">
                    누르면 커서가 있는 곳에 블록이 들어가요.
                  </p>
                  <div className="writeBlockChoices">
                    {blocks
                      .filter((name) => name.includes(query))
                      .map((name) => {
                        const Icon = blockIcons[blocks.indexOf(name)];
                        return (
                          <button
                            type="button"
                            key={name}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertBlock(name)}
                          >
                            <Icon size={15} />
                            {name}
                          </button>
                        );
                      })}
                  </div>
                  {!blocks.some((name) => name.includes(query)) && (
                    <p className="writePanelHint">맞는 블록이 없어요</p>
                  )}
                  <Link
                    className="writeBlockPreviewLink"
                    href={base + '/blocks'}
                    target="_blank"
                    rel="noreferrer"
                  >
                    블록 페이지에서 미리보기
                  </Link>
                </>
              )}
            </>
          )}
        </div>
      </Tabs>
      {tab === '템플릿' && selectedPreview && (
        <aside
          className="writeTemplatePreview"
          aria-label={selectedPreview.name + ' 미리보기'}
        >
          <div>
            <span
              className="writeTemplateLabel"
              style={{
                color: selectedPreview.color,
                background: selectedPreview.background,
              }}
            >
              {selectedPreview.label}
            </span>
            <small>미리보기</small>
          </div>
          <div className="writePreviewSheet">
            <article>
              <h3>{selectedPreview.name}</h3>
              {(selectedPreview.previewSections.length
                ? selectedPreview.previewSections
                : (libraryContent(selectedPreview.id, custom).sections?.map(
                    (section) => section.heading,
                  ) ?? ['내용'])
              ).map((heading, index) => (
                <section key={index}>
                  <h4>{heading || '내용'}</h4>
                  <i />
                  <i />
                </section>
              ))}
            </article>
          </div>
        </aside>
      )}
      <WorkspaceDialog
        open={personPicker !== null}
        onOpenChange={(open) => {
          if (!open) setPersonPicker(null);
        }}
        title={personPicker === 'reviewer' ? '리뷰어 선택' : '참조자 선택'}
      >
        <div className="writePersonPicker">
          <p>
            {personPicker === 'reviewer'
              ? '검토를 맡을 팀장 1명을 선택해 주세요.'
              : '이 문서를 함께 확인할 사람을 선택해 주세요.'}
          </p>
          <label className="writeItemSearch">
            <Search size={15} />
            <input
              aria-label="사람 이름 검색"
              placeholder="이름으로 검색"
              value={personQuery}
              onChange={(e) => setPersonQuery(e.target.value)}
            />
          </label>
          {personPicker === 'cc' && (
            <button
              type="button"
              className="writeSelectAll"
              onClick={() => setPersonDraft(choices.map((m) => m.name))}
            >
              전체 추가
            </button>
          )}
          <div
            className="writePersonOptions"
            role={personPicker === 'reviewer' ? 'radiogroup' : 'group'}
            aria-label={personPicker === 'reviewer' ? '리뷰어' : '참조자'}
          >
            {choices
              .filter((m) => m.name.includes(personQuery.trim()))
              .map((member) => (
                <label key={member.name}>
                  <input
                    type={personPicker === 'reviewer' ? 'radio' : 'checkbox'}
                    name="document-people"
                    checked={personDraft.includes(member.name)}
                    onChange={() =>
                      setPersonDraft(
                        personPicker === 'reviewer'
                          ? [member.name]
                          : personDraft.includes(member.name)
                            ? personDraft.filter((n) => n !== member.name)
                            : [...personDraft, member.name],
                      )
                    }
                  />
                  <UserAvatar name={member.name} />
                  <span>
                    <strong>{member.name}</strong>
                    <small>{member.role}</small>
                  </span>
                  {personDraft.includes(member.name) && <Check size={16} />}
                </label>
              ))}
            {!choices.some((m) => m.name.includes(personQuery.trim())) && (
              <p>검색된 사람이 없어요</p>
            )}
          </div>
          <div className="actions">
            <Button variant="outline" onClick={() => setPersonPicker(null)}>
              취소
            </Button>
            <Button
              onClick={() => {
                update(
                  personPicker === 'reviewer'
                    ? { reviewer: personDraft[0] ?? '' }
                    : { cc: personDraft },
                );
                setPersonPicker(null);
              }}
            >
              확인
            </Button>
          </div>
        </div>
      </WorkspaceDialog>
    </>
  );
}
