import { useState } from 'react';
import { type Template } from '@paperbird/schemas';
import { Search, FilePlus2, ArrowRight, ListTree } from 'lucide-react';
import { Button, Input, Dialog } from './UI';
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
    [q, setQ] = useState(''),
    [picked, setPicked] = useState(initial?.id);
  const list = templates.filter(
    (t) =>
      (!cat || cat === t.category) &&
      (t.name + t.description).toLowerCase().includes(q.toLowerCase()),
  );
  const current = list.find((t) => t.id === picked) ?? list[0];
  return (
    <Dialog title="템플릿 갤러리" wide close={close}>
      <div className={c.gallery}>
        <nav className={c.galleryCol} aria-label="템플릿 범주">
          <p className={c.small}>범주</p>
          {['', ...new Set(templates.map((t) => t.category))].map((k) => (
            <Button
              key={k}
              aria-pressed={cat === k}
              className={c.navItem + ' ' + (cat === k ? c.active : '')}
              onClick={() => setCat(k)}
            >
              {k || '전체 템플릿'}
              <small className={c.push}>
                {templates.filter((t) => !k || t.category === k).length}
              </small>
            </Button>
          ))}
        </nav>
        <div className={c.galleryCol}>
          <div className={c.searchBox}>
            <Search size={16} />
            <Input
              aria-label="템플릿 검색"
              placeholder="템플릿 검색"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {loading ? (
            <p className={c.skeleton} aria-label="불러오는 중" />
          ) : (
            list.map((t) => (
              <button
                key={t.id}
                aria-pressed={current?.id === t.id}
                className={c.docRow}
                onClick={() => setPicked(t.id)}
              >
                <span className={c.tile}>
                  <TemplateIcon category={t.category} />
                </span>
                <span className={c.ellipsis}>
                  <strong>{t.name}</strong>
                  <br />
                  <small>{t.description}</small>
                </span>
                {current?.id === t.id && <ArrowRight size={16} />}
              </button>
            ))
          )}
          {!loading && !list.length && (
            <p className={c.empty}>검색 결과가 없습니다.</p>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
        <section className={c.detail}>
          {current && <Preview t={current} />}{' '}
          {create && (
            <div className={c.row}>
              {current && (
                <Button
                  variant="solid"
                  disabled={pending}
                  onClick={() => create(current.id)}
                >
                  이 템플릿 사용
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => create()}
              >
                <FilePlus2 size={15} />빈 문서
              </Button>
            </div>
          )}
        </section>
      </div>
    </Dialog>
  );
}
