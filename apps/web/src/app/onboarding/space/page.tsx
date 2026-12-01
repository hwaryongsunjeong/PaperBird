'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styled from '@emotion/styled';
import { Onboarding } from '../Onboarding';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { colors, saveSpace, steamId, type Color } from './preview';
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
const Skip = styled.button`
  justify-self: center;
  border: 0;
  background: transparent;
  color: var(--pb-text-tertiary);
  cursor: pointer;
  padding: var(--pb-size-4) var(--pb-size-12);
  font-weight: 600;
  &:hover {
    text-decoration: underline;
  }
`;
export default function Page() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [color, setColor] = useState<Color>('차콜');
  const [linkError, setLinkError] = useState('');
  const [saveError, setSaveError] = useState('');
  return (
    <Onboarding
      caption={
        <>
          게임 하나에
          <br />
          스페이스 하나예요
        </>
      }
      detail="스페이스에서 보고서를 쓰고, 유저 반응 보고서를 받아요."
      title="첫 스페이스 만들기"
      description="운영 중인 게임 하나를 정해 스페이스로 만들어요."
    >
      <form
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          setSaveError('');
          const id = steamId(link.trim());
          if (link.trim() && !id) {
            setLinkError('Steam 게임의 상점 링크를 입력해 주세요.');
            return;
          }
          try {
            saveSpace({ name: name.trim(), color, steamAppId: id });
          } catch {
            setSaveError('스페이스를 저장하지 못했어요. 다시 시도해 주세요.');
            return;
          }
          router.push('/');
        }}
      >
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
                  onChange={() => setColor(c)}
                  style={{ background: colors[c] }}
                />
              ))}
            </div>
          </fieldset>
        </Picker>
        <FormField id="space" label="스페이스 이름">
          <Input
            id="space"
            name="space"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            pattern=".*\S.*"
            placeholder="테트리스RPG"
          />
        </FormField>
        <FormField
          id="steam"
          label="Steam 상점 링크 (선택)"
          help="나중에 스페이스 설정에서 연결해도 돼요."
          error={linkError}
        >
          <Input
            id="steam"
            type="url"
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setLinkError('');
            }}
            aria-invalid={!!linkError}
            aria-describedby="steam-message"
            placeholder="https://store.steampowered.com/app/…"
          />
        </FormField>
        {saveError && <p role="alert">{saveError}</p>}
        <Button type="submit">스페이스 만들기</Button>
        <Skip type="button" onClick={() => router.push('/')}>
          건너뛰기
        </Skip>
      </form>
    </Onboarding>
  );
}
