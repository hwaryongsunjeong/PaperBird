'use client';
import { useSignupDraft } from '@/features/auth/model/SignupDraftProvider';
import { AccountSteps } from '@/features/auth/components/AccountSteps';

import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Layout, Panel, Right } from '@/components/common/AuthLayout';
import {
  AuthBrand,
  emailError,
  passwordError,
} from '@/features/auth/components/AuthControls';
import {
  rememberSignupPreview,
  useSignupPreview,
} from '@/features/auth/model/authPreview';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/common/FormField';
import { TextLink } from '@/components/common/TextLink';
import { Button } from '@/components/ui/button';
import { EmailVerification } from '@/features/auth/components/EmailVerification';
import { useEmailVerification } from '@/features/auth/model/useEmailVerification';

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
const terms = ['[필수] 서비스 이용약관', '[필수] 개인정보 수집·이용'];
const subscribe = () => () => {};
export default function Signup() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const router = useRouter();
  const signup = useSignupDraft();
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
  const verification = useEmailVerification(values.email);
  const [seen, setSeen] = useState<
    Partial<Record<'name' | 'email' | 'password' | 'confirm', boolean>>
  >({});
  const [editedAgreements, setAgreements] = useState<boolean[] | null>(null);
  const agreements = (editedAgreements ?? saved.agreements).slice(0, 2);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const errors = {
    name: values.name.trim() ? '' : '이름을 입력해 주세요.',
    email: emailError(values.email),
    password:
      values.password.length < 12
        ? '비밀번호는 12자 이상이어야 해요.'
        : passwordError(values.password),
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
        <p>계정과 회사 공간을 만들고 팀과 함께 업무를 시작해 보세요.</p>
      </Panel>
      <Right>
        <form
          className="pb-signup-page-form"
          method="post"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              busy ||
              !ready ||
              !verification.verified ||
              !agreements[0] ||
              !agreements[1]
            )
              return;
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
            signup.setDraft({
              name: values.name.trim(),
              email: values.email.trim(),
              password: values.password,
              emailVerificationId: verification.proof!.challengeId!,
            });
            router.push('/onboarding/company');
          }}
        >
          <header>
            <AuthBrand />
            <AccountSteps current={1} />
            <h1>회원가입</h1>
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
                    ? '12자 이상, 영문과 숫자를 함께 써 주세요'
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
                    if (id === 'email') verification.reset();
                    setValues({ ...edited, [id]: e.target.value });
                    setSeen((v) => ({ ...v, [id]: false }));
                    setSaveError('');
                  }}
                />
                {id === 'email' && (
                  <EmailVerification
                    email={values.email}
                    verification={verification}
                  />
                )}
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
              <div className="agreementRow" key={term}>
                <label>
                  <input
                    type="checkbox"
                    checked={agreements[i]}
                    required
                    onChange={(e) =>
                      setAgreements(
                        agreements.map((value, index) =>
                          index === i ? e.target.checked : value,
                        ),
                      )
                    }
                  />
                  {term}
                </label>
                <TextLink
                  href={i === 0 ? '/terms' : '/privacy'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={term + ' 보기'}
                >
                  보기
                </TextLink>
              </div>
            ))}
          </fieldset>
          {saveError && (
            <p className="authFormError" role="alert">
              {saveError}
            </p>
          )}
          <Button
            type="submit"
            disabled={
              !ready ||
              busy ||
              !verification.verified ||
              Object.values(errors).some(Boolean) ||
              !agreements[0] ||
              !agreements[1]
            }
            aria-busy={busy}
          >
            {busy && <span className="pb-login-login-spinner" aria-hidden />}
            다음
          </Button>
          <footer>
            이미 계정이 있나요? <TextLink href="/login">로그인</TextLink>
          </footer>
        </form>
      </Right>
    </Layout>
  );
}
