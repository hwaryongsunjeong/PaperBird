'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Onboarding } from '../Onboarding';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AuthLeaveDialog } from '@/features/auth/components/AuthControls';

export default function Page() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [leave, setLeave] = useState(false);
  const [saveError, setSaveError] = useState('');
  return (
    <Onboarding
      company
      onBrandClick={(event) => {
        if (dirty) {
          event.preventDefault();
          setLeave(true);
        }
      }}
      caption={
        <>
          회사를 만들면
          <br />
          임원이 돼요
        </>
      }
      detail="관리자 계정은 회사를 만든 뒤에 추가할 수 있어요."
      title="회사 만들기"
      description="우리 팀이 함께 쓸 회사 공간을 만들어요."
    >
      <form
        method="post"
        noValidate
        onChange={() => setDirty(true)}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get('company')).trim();
          const field = e.currentTarget.elements.namedItem(
            'company',
          ) as HTMLInputElement;
          setSaveError('');
          if (!name) {
            setError('회사 이름을 입력해 주세요.');
            field.focus();
            return;
          }
          try {
            const saved: unknown = JSON.parse(
              sessionStorage.getItem('pb-company-names') ?? '[]',
            );
            const names: string[] = Array.isArray(saved)
              ? saved.filter(
                  (value): value is string => typeof value === 'string',
                )
              : [];
            if (names.includes(name)) {
              setError('이미 사용 중인 회사 이름이에요.');
              field.focus();
              return;
            }
            sessionStorage.setItem(
              'pb-company-names',
              JSON.stringify([...names, name]),
            );
          } catch {
            setSaveError(
              '회사 정보를 저장하지 못했어요. 입력값을 유지했으니 다시 시도해 주세요.',
            );
            return;
          }
          router.push('/onboarding/space');
        }}
      >
        <FormField id="company" label="회사 이름" error={error}>
          <Input
            id="company"
            name="company"
            required
            placeholder="라온게임즈"
            autoComplete="organization"
            onChange={() => setError('')}
            onBlur={(e) =>
              setError(
                e.target.value.trim() ? '' : '회사 이름을 입력해 주세요.',
              )
            }
            aria-invalid={!!error}
            aria-describedby={error ? 'company-message' : undefined}
          />
        </FormField>
        <fieldset className="pb-company-page-sizes">
          <legend>회사 규모</legend>
          <div>
            {['1–10명', '11–50명', '51–200명', '200명+'].map((label) => (
              <label key={label}>
                <input
                  type="radio"
                  name="size"
                  value={label}
                  defaultChecked={label === '11–50명'}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <FormField id="title" label="내 직함">
          <Input
            id="title"
            name="title"
            placeholder="대표"
            autoComplete="organization-title"
          />
        </FormField>
        <p className="pb-company-page-notice">
          회사를 만든 사람이 임원이 돼요. 임원이 관리자 계정을 하나 추가하면, 그
          관리자가 팀원을 초대할 수 있어요.
        </p>
        {saveError && (
          <p className="authFormError" role="alert">
            {saveError}
          </p>
        )}
        <Button type="submit">회사 만들기</Button>
      </form>
      <AuthLeaveDialog
        open={leave}
        onOpenChange={setLeave}
        onLeave={() => router.push('/')}
      />
    </Onboarding>
  );
}
