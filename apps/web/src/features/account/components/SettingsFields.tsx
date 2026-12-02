import {
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from 'react';
import '@/styles/management.css';
import { SpaceAvatarPicker } from '@/components/common/SpaceAvatarPicker';
import { Switch } from '@/components/ui/switch';
import { inputClass } from '@/features/workspace/model/fields';
import {
  spaceColors,
  type Profile,
  type SpaceSettings,
  type emptyPasswords,
} from '@/features/account/model/settingsModel';

export function SettingsField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-2 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      {isValidElement(children)
        ? cloneElement(children as ReactElement<{ id?: string }>, { id })
        : children}
    </div>
  );
}
export function SettingSwitch({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="accountSwitches flex items-center justify-between gap-5 border-b border-border py-5 last:border-0">
      <div>
        <label htmlFor={id} className="text-sm font-semibold">
          {title}
        </label>
        <p id={id + '-help'} className="mt-1 text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        aria-describedby={id + '-help'}
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}
export function ProfileFields({
  value: p,
  onChange: change,
  email,
}: {
  value: Profile;
  onChange: (p: Profile) => void;
  email: string;
}) {
  return (
    <div className="flex flex-col gap-7">
      <SpaceAvatarPicker
        value={p.avatar}
        onChange={(avatar) => change({ ...p, avatar })}
        title="프로필 이미지 자르기"
        fallback={
          <span className="text-xl font-bold">{p.name.slice(0, 1)}</span>
        }
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SettingsField label="이름">
          <input
            className={inputClass}
            autoComplete="name"
            required
            maxLength={120}
            value={p.name}
            onChange={(e) => change({ ...p, name: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="직무">
          <input
            className={inputClass}
            maxLength={120}
            placeholder="예: 게임 기획자 · 라이브 운영"
            value={p.job}
            onChange={(e) => change({ ...p, job: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="이메일">
          <input
            className={inputClass}
            value={email}
            readOnly
            aria-readonly="true"
          />
        </SettingsField>
        <SettingsField label="집중하고 있는 업무">
          <input
            className={inputClass}
            maxLength={120}
            placeholder="예: 겨울 업데이트 준비"
            value={p.focus}
            onChange={(e) => change({ ...p, focus: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="업무 시간">
          <input
            className={inputClass}
            maxLength={60}
            value={p.hours}
            onChange={(e) => change({ ...p, hours: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="시간대">
          <select
            className={inputClass}
            value={p.timezone}
            onChange={(e) => change({ ...p, timezone: e.target.value })}
          >
            {[
              ['Asia/Seoul', '서울'],
              ['Asia/Tokyo', '도쿄'],
              ['America/Los_Angeles', '로스앤젤레스'],
              ['Europe/London', '런던'],
              ['UTC', 'UTC'],
            ].map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </SettingsField>
      </div>
      <SettingsField label="소개">
        <textarea
          className={inputClass + ' min-h-32 resize-y'}
          maxLength={1000}
          placeholder="함께 일하는 동료에게 나를 소개해 주세요."
          value={p.bio}
          onChange={(e) => change({ ...p, bio: e.target.value })}
        />
      </SettingsField>
    </div>
  );
}
export function SpaceFields({
  value: s,
  onChange: change,
}: {
  value: SpaceSettings;
  onChange: (s: SpaceSettings) => void;
}) {
  return (
    <div className="flex flex-col gap-7">
      <SpaceAvatarPicker
        value={s.avatar}
        onChange={(avatar) => change({ ...s, avatar })}
        fallback={
          <span
            className="grid size-full place-items-center font-bold text-white"
            style={{ background: s.color }}
          >
            {s.name.slice(0, 2)}
          </span>
        }
      />
      <fieldset
        disabled={!!s.avatar}
        className="m-0 min-w-0 space-y-3 border-0 p-0 disabled:opacity-40"
      >
        <legend className="mb-2 text-sm font-semibold">아이콘 색상</legend>
        <div className="flex flex-wrap gap-3">
          {Object.entries(spaceColors).map(([name, color]) => (
            <label
              key={color}
              className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full"
              style={{ background: color }}
            >
              <input
                type="radio"
                name="color"
                aria-label={name}
                className="peer sr-only"
                checked={s.color.toLowerCase() === color}
                onChange={() => change({ ...s, color })}
              />
              <span className="size-3 rounded-full border border-white/70 peer-checked:bg-white peer-focus-visible:ring-4 peer-focus-visible:ring-ring" />
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {s.avatar
            ? '이미지를 삭제하면 아이콘 색상을 다시 선택할 수 있어요.'
            : '스페이스를 구분하기 쉬운 색상을 선택하세요.'}
        </p>
      </fieldset>
      <SettingsField label="스페이스 이름">
        <input
          className={inputClass}
          required
          maxLength={120}
          value={s.name}
          onChange={(e) => change({ ...s, name: e.target.value })}
        />
      </SettingsField>
      <SettingsField label="설명">
        <textarea
          className={inputClass + ' min-h-32'}
          maxLength={1000}
          value={s.description}
          onChange={(e) => change({ ...s, description: e.target.value })}
        />
      </SettingsField>
      <SettingsField label="Steam 게임 ID (선택)">
        <input
          className={inputClass}
          maxLength={100}
          placeholder="예: 570"
          value={s.gameId ?? ''}
          onChange={(e) => change({ ...s, gameId: e.target.value || null })}
        />
      </SettingsField>
    </div>
  );
}
export function PasswordFields({
  value: p,
  onChange: change,
}: {
  value: typeof emptyPasswords;
  onChange: (p: typeof emptyPasswords) => void;
}) {
  return (
    <div className="max-w-xl space-y-5">
      <p className="text-sm text-muted-foreground">
        비밀번호를 변경하면 다른 기기에서 로그아웃됩니다. 현재 기기의 로그인은
        유지돼요.
      </p>
      {(
        [
          ['current', '현재 비밀번호', 'current-password'],
          ['next', '새 비밀번호', 'new-password'],
          ['confirm', '새 비밀번호 확인', 'new-password'],
        ] as const
      ).map(([key, label, complete]) => (
        <SettingsField key={key} label={label}>
          <input
            className={inputClass}
            type="password"
            autoComplete={complete}
            required
            minLength={key === 'current' ? 1 : 12}
            maxLength={128}
            value={p[key]}
            onChange={(e) => change({ ...p, [key]: e.target.value })}
          />
        </SettingsField>
      ))}
      <p className="text-xs text-muted-foreground">
        새 비밀번호는 12~128자로 입력해 주세요.
      </p>
    </div>
  );
}
