import { useState } from 'react';
import { Star, X } from 'lucide-react';
import type { Template } from '@paperbird/schemas';
import { TemplateIcon } from './DocumentParts';
import { Preview } from './Gallery';
import { Button, Select } from './UI';
import * as c from './workspace.css';
export function TemplatePage({
  templates,
  favorites,
  userId,
  select,
  star,
  busy,
}: {
  templates: Template[];
  favorites: string[];
  userId: string;
  select?: (id: string) => void;
  star: (id: string, on: boolean) => void;
  busy: boolean;
}) {
  const [mine, setMine] = useState(false),
    [cat, setCat] = useState(''),
    [picked, setPicked] = useState('');
  const list = templates.filter(
    (t) =>
      (!mine || favorites.includes(t.id) || t.created_by === userId) &&
      (!cat || t.category === cat),
  );
  const t = list.find((t) => t.id === picked);
  return (
    <>
      <h1>템플릿</h1>
      <div className={c.row}>
        {['페이지', 'MY 템플릿'].map((s, i) => (
          <Button
            key={s}
            aria-pressed={mine === !!i}
            onClick={() => setMine(!!i)}
          >
            {s}
          </Button>
        ))}
        <Select
          label="범주"
          value={cat}
          options={['', ...new Set(templates.map((t) => t.category))].map(
            (value) => ({ value, label: value || '전체 범주' }),
          )}
          onChange={setCat}
        />
      </div>
      <div className={c.catalogLayout}>
        <div className={c.catalogCards}>
          {list.map((x) => (
            <button
              key={x.id}
              className={c.card}
              onClick={() => setPicked(x.id)}
            >
              <TemplateIcon category={x.category} />
              <strong>{x.name}</strong>
              <small>{x.description}</small>
            </button>
          ))}
          {!list.length && <p>표시할 템플릿이 없습니다.</p>}
        </div>
        {t && (
          <aside className={c.catalogDetail}>
            <header className={c.between}>
              <h2>{t.name}</h2>
              <Button
                variant="icon"
                aria-label="미리보기 닫기"
                onClick={() => setPicked('')}
              >
                <X size={16} />
              </Button>
            </header>
            <p>{t.description}</p>
            <div className={c.row}>
              <Button
                disabled={!select || busy}
                variant="primary"
                onClick={() => select?.(t.id)}
              >
                템플릿 사용
              </Button>
              <Button
                disabled={busy}
                aria-pressed={favorites.includes(t.id)}
                aria-label="즐겨찾기"
                onClick={() => star(t.id, !favorites.includes(t.id))}
              >
                <Star
                  size={16}
                  fill={favorites.includes(t.id) ? 'currentColor' : 'none'}
                />
              </Button>
            </div>
            <Preview t={t} />
          </aside>
        )}
      </div>
    </>
  );
}
