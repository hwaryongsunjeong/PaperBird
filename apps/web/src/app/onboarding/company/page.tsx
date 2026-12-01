'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styled from '@emotion/styled';
import { Onboarding } from '../Onboarding';
import { FormField } from '@/components/FormField';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
const Sizes = styled.fieldset`
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
  legend {
    font-size: var(--pb-size-13);
    font-weight: 600;
    padding: 0;
    margin-bottom: var(--pb-size-4);
  }
  div {
    display: flex;
    background: var(--pb-surface-muted);
    border-radius: var(--pb-size-12);
    padding: var(--pb-size-4);
    min-height: var(--pb-size-48);
  }
  label {
    flex: 1;
    position: relative;
    display: grid;
    place-items: center;
    font-size: var(--pb-size-13);
    cursor: pointer;
    text-align: center;
    border-radius: var(--pb-size-8);
  }
  input {
    position: absolute;
    opacity: 0;
  }
  label:has(:checked) {
    background: var(--pb-surface);
    font-weight: 600;
  }
  label:has(:focus-visible) {
    outline: 2px solid var(--pb-text-primary);
  }
`;
const Notice = styled.p`
  padding: var(--pb-size-16);
  margin: 0;
  border-radius: var(--pb-size-12);
  font-size: var(--pb-size-13);
  background: var(--pb-onboarding-note);
  color: var(--pb-text-tertiary);
`;
export default function Page() {
  const router = useRouter();
  const [error, setError] = useState('');
  return (
    <Onboarding
      company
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
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get('company')).trim();
          if (!name) {
            setError('회사 이름을 입력해 주세요.');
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
              return;
            }
            sessionStorage.setItem(
              'pb-company-names',
              JSON.stringify([...names, name]),
            );
          } catch {
            /* Storage is optional for this frontend preview. */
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
            aria-invalid={!!error}
            aria-describedby={error ? 'company-message' : undefined}
          />
        </FormField>
        <Sizes>
          <legend>회사 규모</legend>
          <div>
            {['1–10명', '11–50명', '51–200명', '200명+'].map((label) => (
              <label key={label}>
                <input type="radio" name="size" value={label} />
                {label}
              </label>
            ))}
          </div>
        </Sizes>
        <FormField id="title" label="내 직함">
          <Input
            id="title"
            name="title"
            placeholder="대표"
            autoComplete="organization-title"
          />
        </FormField>
        <Notice>
          회사를 만든 사람이 임원이 돼요. 임원이 관리자 계정을 하나 추가하면, 그
          관리자가 팀원을 초대할 수 있어요.
        </Notice>
        <Button type="submit">회사 만들기</Button>
      </form>
    </Onboarding>
  );
}
