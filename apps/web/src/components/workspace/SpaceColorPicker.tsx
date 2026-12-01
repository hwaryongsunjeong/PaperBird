import styled from '@emotion/styled';
import { colors, type Color } from './spacePreview';
const Picker = styled.div`
  display: flex;
  align-items: center;
  gap: var(--pb-size-16);
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    padding: 0;
    margin-bottom: var(--pb-size-8);
    font-size: var(--pb-size-13);
    font-weight: 600;
  }
  fieldset div {
    display: flex;
    gap: var(--pb-size-8);
    flex-wrap: wrap;
  }
  input {
    appearance: none;
    margin: 0;
    width: var(--pb-size-36);
    height: var(--pb-size-36);
    border-radius: var(--pb-size-10);
    cursor: pointer;
  }
  input:checked {
    outline: 2px solid var(--pb-text-primary);
    outline-offset: 2px;
  }
  input:focus-visible {
    box-shadow: 0 0 0 5px var(--pb-brand-soft);
  }
`;
const Icon = styled.span`
  display: grid;
  place-items: center;
  flex: none;
  width: 64px;
  height: 64px;
  border-radius: var(--pb-size-18);
  font-size: var(--pb-size-20);
  font-weight: 700;
  color: var(--pb-surface);
`;
export function SpaceColorPicker({
  name,
  color,
  onChange,
}: {
  name: string;
  color: Color;
  onChange: (color: Color) => void;
}) {
  return (
    <Picker>
      <Icon aria-hidden style={{ background: colors[color] }}>
        {Array.from(name.trim() || '테트')
          .slice(0, 2)
          .join('')}
      </Icon>
      <fieldset>
        <legend>아이콘 색</legend>
        <div>
          {(Object.keys(colors) as Color[]).map((c) => (
            <input
              key={c}
              type="radio"
              name="color"
              value={c}
              aria-label={c}
              checked={color === c}
              onChange={() => onChange(c)}
              style={{ background: colors[c] }}
            />
          ))}
        </div>
      </fieldset>
    </Picker>
  );
}
