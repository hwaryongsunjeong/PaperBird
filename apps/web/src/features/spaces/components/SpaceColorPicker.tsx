import { colors, type Color } from '@/features/spaces/model/spacePreview';

export function SpaceColorPicker({
  name,
  color,
  onChange,
  showIcon = true,
  disabled = false,
}: {
  showIcon?: boolean;
  disabled?: boolean;
  name: string;
  color: Color;
  onChange: (color: Color) => void;
}) {
  return (
    <div className="pb-workspace-space-color-picker-picker">
      {showIcon && (
        <span
          className="pb-workspace-space-color-picker-icon"
          aria-hidden
          style={{ background: colors[color] }}
        >
          {Array.from(name.trim() || '테트')
            .slice(0, 2)
            .join('')}
        </span>
      )}
      <fieldset disabled={disabled} data-image-active={disabled}>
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
        {disabled && (
          <small>이미지를 삭제하면 아이콘 색을 선택할 수 있어요.</small>
        )}
      </fieldset>
    </div>
  );
}
