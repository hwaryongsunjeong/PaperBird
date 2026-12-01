'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Onboarding } from '../Onboarding';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { AuthGamePicker, type PreviewGame } from '@/components/AuthGamePicker';
import { SpaceColorPicker } from '@/components/workspace/SpaceColorPicker';
import {
  saveSpace,
  steamId,
  type Color,
} from '@/components/workspace/spacePreview';

export default function Page() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [color, setColor] = useState<Color>('차콜');
  const [linkError, setLinkError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [nameError, setNameError] = useState('');
  const [selected, setSelected] = useState<PreviewGame | null>(null);
  const validateGame = () =>
    link.trim() && !selected && !steamId(link.trim())
      ? '목록에서 게임을 선택하거나 Steam 상점 링크를 입력해 주세요.'
      : '';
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
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSaveError('');
          if (!name.trim()) {
            setNameError('스페이스 이름을 입력해 주세요.');
            (
              event.currentTarget.elements.namedItem(
                'space',
              ) as HTMLInputElement
            )?.focus();
            return;
          }
          const invalidGame = validateGame();
          if (invalidGame) {
            setLinkError(invalidGame);
            document.getElementById('steam')?.focus();
            return;
          }
          const id = selected?.id ?? steamId(link.trim());
          try {
            saveSpace({ name: name.trim(), color, steamAppId: id });
          } catch {
            setSaveError('스페이스를 저장하지 못했어요. 다시 시도해 주세요.');
            return;
          }
          router.push('/');
        }}
      >
        <SpaceColorPicker name={name} color={color} onChange={setColor} />
        <FormField id="space" label="스페이스 이름" error={nameError}>
          <Input
            id="space"
            name="space"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError('');
            }}
            onBlur={() =>
              setNameError(name.trim() ? '' : '스페이스 이름을 입력해 주세요.')
            }
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'space-message' : undefined}
            required
            pattern=".*\S.*"
            placeholder="테트리스RPG"
          />
        </FormField>
        <FormField
          id="steam"
          label="게임 또는 Steam 상점 링크 (선택)"
          help="나중에 스페이스 설정에서 연결해도 돼요."
          error={linkError}
        >
          <AuthGamePicker
            value={link}
            selected={selected}
            onSelect={(game) => {
              setSelected(game);
              setLinkError('');
            }}
            onChange={(value) => {
              setLink(value);
              setLinkError('');
            }}
            onBlur={() => setLinkError(validateGame())}
            invalid={!!linkError}
          />
        </FormField>
        {saveError && <p role="alert">{saveError}</p>}
        <Button type="submit">스페이스 만들기</Button>
        <button
          className="pb-space-page-skip"
          type="button"
          onClick={() => router.push('/')}
        >
          건너뛰기
        </button>
      </form>
    </Onboarding>
  );
}
