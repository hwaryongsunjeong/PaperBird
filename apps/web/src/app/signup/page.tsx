'use client';
import styled from '@emotion/styled';
import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Layout, Panel, Right, Brand } from '@/components/AuthLayout';
import { Input } from '@/components/Input';
import { FormField } from '@/components/FormField';
import { TextLink } from '@/components/TextLink';
import { Button } from '@/components/Button';

const Art = styled(Panel)`
  --illustration: url('/images/signup.webp');
`;
const Form = styled.form`
  width: 100%;
  max-width: var(--pb-size-420);
  display: grid;
  gap: var(--pb-size-16);
  header strong {
    display: flex;
    align-items: center;
    gap: var(--pb-size-12);
    font-size: var(--pb-size-24);
  }
  h1 {
    font-size: var(--pb-size-32);
    line-height: 1.3;
    margin: 0;
    letter-spacing: -0.02em;
  }
  header p {
    margin: var(--pb-size-4) 0;
    color: var(--pb-text-muted);
  }
  footer,
  nav {
    text-align: center;
    font-size: var(--pb-size-13);
    color: var(--pb-text-muted);
  }
  nav {
    margin: var(--pb-size-12) 0 var(--pb-size-8);
  }
  nav a {
    color: var(--pb-text-secondary);
    text-decoration: underline;
  }
  footer {
    margin-top: var(--pb-size-8);
  }
`;
const Steps = styled.ol`
  display: flex;
  align-items: center;
  list-style: none;
  padding: 0;
  margin: var(--pb-size-24) 0;
  gap: var(--pb-size-12);
  li {
    display: flex;
    align-items: center;
    gap: var(--pb-size-8);
    font-size: var(--pb-size-13);
    color: var(--pb-text-muted);
  }
  li:first-of-type {
    flex: 1;
    color: var(--pb-text-primary);
    font-weight: 600;
  }
  li:first-of-type::after {
    content: '';
    height: 1px;
    background: var(--pb-border);
    flex: 1;
  }
  b {
    width: var(--pb-size-28);
    height: var(--pb-size-28);
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--pb-surface-muted);
  }
  [aria-current] b {
    background: var(--pb-brand);
    color: var(--pb-surface);
  }
`;
const Agreements = styled.fieldset`
  margin: var(--pb-size-8) 0;
  padding: var(--pb-size-16) 0 0;
  border: 0;
  border-top: 1px solid var(--pb-border);
  display: grid;
  gap: var(--pb-size-20);
  label {
    display: flex;
    align-items: center;
    gap: var(--pb-size-8);
    font-size: var(--pb-size-13);
  }
  input {
    width: var(--pb-size-20);
    height: var(--pb-size-20);
    margin: 0;
    accent-color: var(--pb-brand);
  }
`;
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
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [seen, setSeen] = useState<
    Partial<Record<keyof typeof values, boolean>>
  >({});
  const [agreements, setAgreements] = useState([false, false, false]);
  const errors = {
    name: values.name.trim() ? '' : '이름을 입력해 주세요.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
      ? ''
      : '이메일 주소를 확인해 주세요.',
    password:
      values.password.length >= 8 &&
      /[a-z]/i.test(values.password) &&
      /\d/.test(values.password)
        ? ''
        : '8자 이상, 영문과 숫자를 함께 써 주세요.',
    confirm:
      values.confirm && values.confirm === values.password
        ? ''
        : '비밀번호를 다시 확인해 주세요.',
  };
  const valid =
    ready &&
    !Object.values(errors).some(Boolean) &&
    agreements[0] &&
    agreements[1];
  return (
    <Layout>
      <Art>
        <h2>
          플랫폼 가입 한 번이면
          <br />
          회사를 만들 수 있어요
        </h2>
        <p>
          가입한 뒤 회사를 만들면 임원 권한이 주어지고, 관리자 계정을 하나
          지정해 팀을 초대해요.
        </p>
      </Art>
      <Right>
        <Form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) router.push('/verify-email');
          }}
        >
          <header>
            <Brand />
            <Steps aria-label="가입 단계">
              <li aria-current="step">
                <b>1</b>계정
              </li>
              <li>
                <b>2</b>회사
              </li>
            </Steps>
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
                  onChange={(e) =>
                    setValues({ ...values, [id]: e.target.value })
                  }
                />
              </FormField>
            );
          })}
          <Agreements aria-label="약관 동의">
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
          </Agreements>
          <nav aria-label="약관 전문">
            약관 전문 보기 · <TextLink href="/terms">이용약관</TextLink> ·{' '}
            <TextLink href="/privacy">개인정보 처리방침</TextLink>
          </nav>
          <Button type="submit" disabled={!valid}>
            다음 · 이메일 인증　→
          </Button>
          <footer>
            이미 계정이 있나요? <TextLink href="/login">로그인</TextLink>
          </footer>
        </Form>
      </Right>
    </Layout>
  );
}
