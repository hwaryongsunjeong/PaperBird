import { useState } from 'react';
import { Layers, Code2, Palette, Rocket, Plus } from 'lucide-react';
import { type Space } from '@paperbird/schemas';
import { Button, Dialog, Input, Select } from './UI';
import * as c from './workspace.css';
const icons = { layers: Layers, code: Code2, palette: Palette, rocket: Rocket };
export function SpaceIcon({ icon }: { icon: Space['icon'] }) {
  const Icon = icons[icon];
  return <Icon size={18} />;
}
export function SpaceList({
  spaces,
  selected,
  open,
  create,
}: {
  spaces: Space[];
  selected: string;
  open: (id: string) => void;
  create?: (v: Omit<Space, 'space_id' | 'workspace_id'>) => Promise<unknown>;
}) {
  const [q, setQ] = useState(''),
    [dialog, setDialog] = useState(false),
    [icon, setIcon] = useState<Space['icon']>('layers'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <>
      <div className={c.spaceFilter}>
        <Input
          aria-label="스페이스 필터"
          placeholder="스페이스 이름 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {create && (
          <Button
            variant="icon"
            aria-label="스페이스 만들기"
            onClick={() => {
              setError('');
              setDialog(true);
            }}
          >
            <Plus size={16} />
          </Button>
        )}
      </div>
      {spaces
        .filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
        .map((s) => (
          <Button
            key={s.space_id}
            className={
              c.navItem + ' ' + (s.space_id === selected ? c.active : '')
            }
            onClick={() => open(s.space_id)}
          >
            <SpaceIcon icon={s.icon} />
            {s.name}
          </Button>
        ))}
      {dialog && create && (
        <Dialog title="스페이스 만들기" close={() => setDialog(false)}>
          <form
            className={c.spaceForm}
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget);
              setBusy(true);
              try {
                await create({
                  name: String(f.get('name')),
                  key: String(f.get('key')),
                  description: String(f.get('description')),
                  icon,
                });
                setDialog(false);
              } catch (e) {
                setError(e instanceof Error ? e.message : '생성 실패');
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              이름
              <Input name="name" required maxLength={80} />
            </label>
            <label>
              키
              <Input
                name="key"
                required
                pattern="[A-Za-z][A-Za-z0-9_\-]{0,19}"
                placeholder="GAME"
              />
            </label>
            <label>
              설명
              <Input name="description" maxLength={1000} />
            </label>
            <Select
              label="아이콘"
              value={icon}
              options={Object.keys(icons).map((value, i) => ({
                value,
                label: ['스페이스', '코드', '디자인', '출시'][i],
              }))}
              onChange={(v) => setIcon(v as Space['icon'])}
            />
            {error && <p role="alert">{error}</p>}
            <Button type="submit" variant="primary" disabled={busy}>
              생성
            </Button>
          </form>
        </Dialog>
      )}
    </>
  );
}
