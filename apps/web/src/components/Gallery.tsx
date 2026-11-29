import { useState } from 'react';
import { type Template } from '@paperbird/schemas';
import { Search, X, ArrowLeft, ListTree } from 'lucide-react';
import { Button, Input, Menu, Select } from './UI';
import { TemplateIcon } from './DocumentParts';
import * as c from './workspace.css';
export function Preview({ t }: { t: Template }) {
  return (
    <>
      <div className={c.row}>
        <ListTree size={16} />
        <small>섹션 미리보기</small>
      </div>
      <div className={c.previewPage}>
        <small className={c.small}>{t.category}</small>
        <h2>{t.name}</h2>
        <p className={c.small}>{t.description}</p>
        {t.sections.map((s) => (
          <div key={s.id} className={c.docSection}>
            <strong>{s.heading}</strong>{' '}
            {s.required && <small className={c.small}>필수</small>}
            <p className={c.small}>{s.description}</p>
          </div>
        ))}
      </div>
    </>
  );
}
export function Gallery({
  templates,
  initial,
  close,
  create,
  pending,
  loading,
  error,
}: {
  templates: Template[];
  initial: Template | null;
  close: () => void;
  create?: (id?: string) => void;
  pending: boolean;
  loading: boolean;
  error?: string;
}) {
  const [cat, setCat] = useState(''),
    [sort, setSort] = useState('기본 순서'),
    [scope, setScope] = useState('전체'),
    [blocks, setBlocks] = useState(false),
    [q, setQ] = useState(''),
    [picked, setPicked] = useState(initial?.id);
  const list = templates.filter(
    (t) =>
      (scope === '전체' || t.scope === 'workspace') &&
      (!cat || cat === t.category) &&
      (t.name + t.description).toLowerCase().includes(q.toLowerCase()),
  );
  if (sort === '이름순')
    list.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  const current = list.find((t) => t.id === picked);
  return (
    <aside className={c.templatePanel} aria-label="템플릿 패널">
      <header className={c.between}>
        <strong>페이지 템플릿</strong>
        <Button variant="icon" aria-label="템플릿 패널 닫기" onClick={close}>
          <X size={16} />
        </Button>
      </header>
      {current && (
        <div className={c.floatingPreview} aria-label="선택한 템플릿 미리보기">
          <Button onClick={() => setPicked(undefined)}>
            <ArrowLeft size={14} />
            목록
          </Button>
          <Preview t={current} />
          {create && (
            <Button
              variant="primary"
              disabled={pending}
              onClick={() => create(current.id)}
            >
              현재 문서에 적용
            </Button>
          )}
        </div>
      )}
      <>
        <div className={c.row}>
          <Button aria-pressed={!blocks} onClick={() => setBlocks(false)}>
            페이지
          </Button>
          <Button
            aria-pressed={blocks}
            onClick={() => {
              setBlocks(true);
              setPicked(undefined);
            }}
          >
            블록
          </Button>
        </div>
        {blocks ? (
          <p>재사용 블록은 준비 중입니다.</p>
        ) : (
          <>
            <Select
              label="스페이스 선택"
              value={scope}
              options={['전체', '개발 스튜디오'].map((value) => ({
                value,
                label: value,
              }))}
              onChange={setScope}
            />
            <div className={c.searchBox}>
              <Search size={15} />
              <Input
                placeholder="이름이나 주제로 검색"
                aria-label="템플릿 검색"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className={c.chips}>
              {['', ...new Set(templates.map((t) => t.category))]
                .slice(0, 4)
                .map((k) => (
                  <Button
                    key={k}
                    aria-pressed={cat === k}
                    onClick={() => setCat(k)}
                  >
                    {k || '전체'}
                  </Button>
                ))}
              <Menu
                label="범주 더보기"
                trigger="···"
                choices={Array.from(
                  new Set(templates.map((t) => t.category)),
                ).map((k) => ({
                  label: k,
                  active: k === cat,
                  run: () => setCat(k),
                }))}
              />
            </div>
            <Select
              label="템플릿 정렬"
              value={sort}
              options={['기본 순서', '이름순'].map((value) => ({
                value,
                label: value,
              }))}
              onChange={setSort}
            />
            <p className={c.small}>{list.length}개 템플릿</p>
            {loading ? (
              <div className={c.skeleton} />
            ) : (
              list.map((t) => (
                <button
                  className={c.docRow}
                  key={t.id}
                  aria-pressed={picked === t.id}
                  onClick={() => setPicked(t.id)}
                >
                  <span className={c.tile}>
                    <TemplateIcon category={t.category} />
                  </span>
                  <span>
                    <strong>{t.name}</strong>
                    <br />
                    <small>{t.description}</small>
                  </span>
                </button>
              ))
            )}
            {!loading && !list.length && <p>일치하는 템플릿이 없습니다.</p>}
          </>
        )}
      </>
      {error && <p role="alert">{error}</p>}
    </aside>
  );
}
