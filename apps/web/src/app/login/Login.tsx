'use client';
import Image from 'next/image';
import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Checkbox } from '@/components/Checkbox';
import { TextLink } from '@/components/TextLink';

const Layout = styled.main`
  min-height: 100svh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  @media (max-width: 760px) {
    grid-template-columns: 1fr;
    aside {
      display: none;
    }
  }
`;
const Panel = styled.aside`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: var(--pb-illustration-paper) url('/images/login.webp') center /
    cover no-repeat;
  h2 span,
  p span {
    background-color: var(--pb-illustration-caption);
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  padding: var(--pb-size-72);
  h2 {
    font-size: var(--pb-size-32);
    line-height: 1.35;
    margin: 0;
  }
  p {
    margin-bottom: 0;
  }
`;
const Right = styled.section`
  display: grid;
  place-items: center;
  padding: var(--pb-size-24);
  min-width: 0;
`;
const Form = styled.form`
  width: 100%;
  max-width: var(--pb-size-420);
  display: grid;
  gap: var(--pb-size-20);
  header strong {
    display: flex;
    align-items: center;
    gap: var(--pb-size-12);
    font-size: var(--pb-size-24);
  }
  h1 {
    font-size: var(--pb-size-32);
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.3;
    margin: var(--pb-size-28) 0 var(--pb-size-4);
  }
  header p,
  footer {
    color: var(--pb-text-muted);
    margin: 0;
  }
  header {
    margin-bottom: var(--pb-size-8);
  }
  footer {
    text-align: center;
    font-size: var(--pb-size-13);
    margin-top: var(--pb-size-8);
  }
`;
const Options = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--pb-size-8);
  flex-wrap: wrap;
  font-size: var(--pb-size-13);
  padding: var(--pb-size-8) 0;
`;
const spin = keyframes`to{transform:rotate(360deg)}`;
const Spinner = styled.span`
  display: inline-block;
  width: var(--pb-size-16);
  height: var(--pb-size-16);
  border: var(--pb-size-2) solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  vertical-align: middle;
  animation: ${spin} 0.8s linear infinite;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
const ErrorText = styled.p`
  margin: 0;
  color: var(--pb-warning);
`;
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function Login({
  preview,
}: {
  preview?: 'invalid' | 'loading' | 'server';
}) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const router = useRouter();
  const [errors, setErrors] = useState({
    email: preview === 'invalid' ? '이메일 주소를 확인해 주세요.' : '',
    password: '',
  });
  const [busy, setBusy] = useState(preview === 'loading');
  const [failed, setFailed] = useState(preview === 'server');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const email = form.elements.namedItem('email') as HTMLInputElement;
    const password = form.elements.namedItem('password') as HTMLInputElement;
    const next = {
      email: email.validity.valid ? '' : '이메일 주소를 확인해 주세요.',
      password: password.value ? '' : '비밀번호를 입력해 주세요.',
    };
    setErrors(next);
    setFailed(false);
    if (next.email || next.password) {
      (next.email ? email : password).focus();
      return;
    }
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setBusy(false);
    if (preview === 'server') {
      setFailed(true);
      return;
    }
    router.push('/');
  }
  return (
    <Layout>
      <Panel>
        <h2>
          <span>
            게임사 보고서,
            <br />
            오목이와 함께 써요
          </span>
        </h2>
        <p>
          <span>
            작성부터 검토, 매주 금요일 유저 반응 보고까지 한 곳에서 이어져요.
          </span>
        </p>
      </Panel>
      <Right>
        <Form method="post" noValidate onSubmit={submit}>
          <header>
            <strong>
              <Image
                src="/images/bird-emblem.webp"
                width={36}
                height={24}
                alt=""
              />
              PaperBird
            </strong>
            <h1>다시 만나서 반가워요</h1>
            <p>회사 이메일로 로그인해 주세요.</p>
          </header>
          {(['email', 'password'] as const).map((id) => (
            <FormField
              key={id}
              id={id}
              label={id === 'email' ? '이메일' : '비밀번호'}
              error={errors[id]}
            >
              <Input
                id={id}
                name={id}
                type={id}
                disabled={!ready}
                required
                autoComplete={id === 'email' ? 'username' : 'current-password'}
                placeholder={
                  id === 'email' ? 'name@company.com' : '비밀번호를 입력하세요'
                }
                aria-invalid={!!errors[id]}
                aria-describedby={errors[id] ? id + '-message' : undefined}
                onChange={() => {
                  setErrors((old) => ({ ...old, [id]: '' }));
                  setFailed(false);
                }}
              />
            </FormField>
          ))}
          <Options>
            <Checkbox label="로그인 상태 유지" defaultChecked />
            <TextLink href="/forgot-password">비밀번호를 잊으셨나요?</TextLink>
          </Options>
          {failed && (
            <ErrorText role="alert">
              이메일 또는 비밀번호가 맞지 않아요
            </ErrorText>
          )}
          <Button type="submit" disabled={!ready || busy} aria-busy={busy}>
            {busy ? (
              <>
                <Spinner /> 로그인 중
              </>
            ) : (
              '로그인'
            )}
          </Button>
          <footer>
            아직 계정이 없나요? <TextLink href="/signup">회원가입</TextLink>
          </footer>
        </Form>
      </Right>
    </Layout>
  );
}
