'use client';
import { AccountSteps } from '@/components/AccountSteps';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Layout, Panel, Right } from '@/components/AuthLayout';
import {
  AuthBrand,
  emailError,
  passwordError,
} from '@/components/AuthControls';
import {
  rememberSignupPreview,
  useSignupPreview,
} from '@/components/authPreview';
import { Input } from '@/components/Input';
import { FormField } from '@/components/FormField';
import { TextLink } from '@/components/TextLink';
import { Button } from '@/components/Button';

const fields = [
  ['name', '이름', '이름을 입력하세요', 'text', 'name'],
  ['email', '이메일', 'name@company.com', 'email', 'email'],
  ['password', '비밀번호', '비밀번호를 입력하세요', 'password', 'new-password'],
  [
    'confirm',
    '비밀번호 확인',
    '비밀번호를 한 번 더 입력하세요',
    'password',
    'new-password',
  ],
] as const;
const terms = [
  '[필수] 서비스 이용약관',
  '[필수] 개인정보 수집·이용',
  '[선택] 제품 소식 메일 받기',
];
const subscribe = () => () => {};
export default function Signup() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const router = useRouter();
  const saved = useSignupPreview();
  const [edited, setValues] = useState<{
    name?: string;
    email?: string;
    password: string;
    confirm: string;
  }>({
    password: '',
    confirm: '',
  });
  const values = { ...saved, ...edited };
  const [seen, setSeen] = useState<
    Partial<Record<'name' | 'email' | 'password' | 'confirm', boolean>>
  >({});
  const [editedAgreements, setAgreements] = useState<boolean[] | null>(null);
  const agreements = editedAgreements ?? saved.agreements;
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const errors = {
    name: values.name.trim() ? '' : '이름을 입력해 주세요.',
    email: emailError(values.email),
    password: passwordError(values.password),
    confirm:
      values.confirm && values.confirm === values.password
        ? ''
        : '비밀번호를 다시 확인해 주세요.',
  };
  return (
    <Layout>
      <Panel className="pb-signup-page-art">
        <h2>
          플랫폼 가입 한 번이면
          <br />
          회사를 만들 수 있어요
        </h2>
        <p>
          가입한 뒤 회사를 만들면 임원 권한이 주어지고, 관리자 계정을 하나
          지정해 팀을 초대해요.
        </p>
      </Panel>
      <Right>
        <form
          className="pb-signup-page-form"
          method="post"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy || !ready || !agreements[0] || !agreements[1]) return;
            const invalid = fields.find(([id]) => errors[id]);
            setSeen({ name: true, email: true, password: true, confirm: true });
            if (invalid) {
              (
                e.currentTarget.elements.namedItem(
                  invalid[0],
                ) as HTMLInputElement
              )?.focus();
              return;
            }
            setSaveError('');
            try {
              rememberSignupPreview({
                name: values.name.trim(),
                email: values.email.trim(),
                agreements,
              });
            } catch {
              setSaveError(
                '가입 정보를 이어서 표시하지 못했어요. 입력값을 유지했으니 다시 시도해 주세요.',
              );
              return;
            }
            setBusy(true);
            await new Promise((resolve) => setTimeout(resolve, 300));
            router.push('/verify-email');
          }}
        >
          <header>
            <AuthBrand />
            <AccountSteps current={1} />
            <h1>회원가입</h1>
            <p>먼저 내 계정을 만들어요.</p>
          </header>
          {fields.map(([id, label, placeholder, type, autoComplete]) => {
            const error = seen[id] ? errors[id] : undefined;
            return (
              <FormField
                key={id}
                id={id}
                label={label}
                error={error}
                help={
                  id === 'password'
                    ? '8자 이상, 영문과 숫자를 함께 써 주세요'
                    : undefined
                }
              >
                <Input
                  id={id}
                  name={id}
                  value={values[id]}
                  type={type}
                  placeholder={placeholder}
                  autoComplete={autoComplete}
                  required
                  disabled={!ready}
                  aria-invalid={!!error}
                  aria-describedby={
                    error || id === 'password' ? id + '-message' : undefined
                  }
                  onBlur={() => setSeen((v) => ({ ...v, [id]: true }))}
                  onChange={(e) => {
                    setValues({ ...edited, [id]: e.target.value });
                    setSeen((v) => ({ ...v, [id]: false }));
                    setSaveError('');
                  }}
                />
              </FormField>
            );
          })}
          <fieldset
            className="pb-signup-page-agreements"
            aria-label="약관 동의"
          >
            <label>
              <input
                type="checkbox"
                checked={agreements.every(Boolean)}
                onChange={(e) =>
                  setAgreements(terms.map(() => e.target.checked))
                }
              />
              전체 동의
            </label>
            {terms.map((term, i) => (
              <label key={term}>
                <input
                  type="checkbox"
                  checked={agreements[i]}
                  onChange={(e) =>
                    setAgreements(
                      agreements.map((v, j) =>
                        i === j ? e.target.checked : v,
                      ),
                    )
                  }
                />
                {term}
              </label>
            ))}
          </fieldset>
          <nav aria-label="약관 전문">
            약관 전문 보기 ·{' '}
            <TextLink href="/terms" target="_blank" rel="noopener noreferrer">
              이용약관
            </TextLink>{' '}
            ·{' '}
            <TextLink href="/privacy" target="_blank" rel="noopener noreferrer">
              개인정보 처리방침
            </TextLink>
          </nav>
          {saveError && (
            <p className="authFormError" role="alert">
              {saveError}
            </p>
          )}
          <Button
            type="submit"
            disabled={!ready || busy || !agreements[0] || !agreements[1]}
            aria-busy={busy}
          >
            {busy && <span className="pb-login-login-spinner" aria-hidden />}
            다음 · 이메일 인증　→
          </Button>
          <footer>
            이미 계정이 있나요? <TextLink href="/login">로그인</TextLink>
          </footer>
        </form>
      </Right>
    </Layout>
  );
}
