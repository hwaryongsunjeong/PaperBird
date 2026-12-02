'use client';
import { useEffect, useRef, useState } from 'react';
import { api, type Account } from '@/lib/server-api/client';
import { useRouter } from 'next/navigation';

import { Onboarding } from '@/app/(onboarding)/onboarding/Onboarding';
import { spaceColors } from './connected/settingsModel';
import { SpaceAvatarPicker } from './SpaceAvatarPicker';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { AuthGamePicker, type PreviewGame } from '@/components/AuthGamePicker';
import { SpaceColorPicker } from '@/components/workspace/SpaceColorPicker';
import {
  saveSpace,
  readSpaces,
  steamId,
  type Color,
} from '@/components/workspace/spacePreview';

export function SpaceCreate({ first = false }: { first?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [account, setAccount] = useState<Account | null>(null);
  const [busy, setBusy] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [attempt, retry] = useState(0);
  const submitting = useRef(false);
  const savedId = useRef<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    setAccountError('');
    void api<Account>('identity', '/auth/me', { signal: abort.signal })
      .then(setAccount)
      .catch((e: Error) => {
        if (!abort.signal.aborted) setAccountError(e.message);
      });
    return () => abort.abort();
  }, [attempt]);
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
      title={first ? '첫 스페이스 만들기' : '스페이스 추가하기'}
      description="운영 중인 게임 하나를 정해 스페이스로 만들어요."
    >
      <form
        method="post"
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (submitting.current || !account) return;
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
          if (
            !account.user &&
            readSpaces().some(
              (space) =>
                space.name === name.trim() && space.id !== savedId.current,
            )
          ) {
            setNameError('같은 이름의 스페이스가 있어요.');
            return;
          }
          const id = selected?.id ?? steamId(link.trim());
          const company = account?.companies?.find(
            (company) => company.role === 'admin',
          );
          if (account.user && !company) {
            setSaveError('스페이스 생성은 회사 관리자만 할 수 있어요.');
            return;
          }
          submitting.current = true;
          setBusy(true);
          try {
            if (company && !savedId.current) {
              const created = await api<{ id: string }>(
                'identity',
                '/companies/' + company.id + '/spaces',
                {
                  method: 'POST',
                  csrf: account?.csrfToken,
                  body: {
                    name: name.trim(),
                    gameId: id,
                    color: spaceColors[color],
                  },
                },
              );
              savedId.current = created.id;
            }
            if (company && savedId.current) {
              await api(
                'identity',
                '/spaces/' + savedId.current + '/settings',
                {
                  method: 'PATCH',
                  csrf: account.csrfToken,
                  body: {
                    name: name.trim(),
                    gameId: id,
                    avatar,
                    color: spaceColors[color],
                  },
                },
              );
            }
            const spaceId =
              savedId.current ||
              (first && !readSpaces().length
                ? 'local'
                : 'local-' + crypto.randomUUID());
            saveSpace({
              name: name.trim(),
              color,
              steamAppId: id,
              avatar,
              id: spaceId,
              companyId: company?.id,
            });
          } catch (e) {
            setSaveError(
              e instanceof Error
                ? e.message
                : '스페이스를 저장하지 못했어요. 다시 시도해 주세요.',
            );
            return;
          } finally {
            submitting.current = false;
            setBusy(false);
          }
          router.push('/onboarding/invite');
        }}
      >
        <fieldset disabled={busy} className="contents">
          <SpaceAvatarPicker value={avatar} onChange={setAvatar} />
          <SpaceColorPicker
            name={name}
            color={color}
            onChange={setColor}
            disabled={!!avatar}
            showIcon={!avatar}
          />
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
                setNameError(
                  name.trim() ? '' : '스페이스 이름을 입력해 주세요.',
                )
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
          {accountError && (
            <div role="alert">
              <p>{accountError}</p>
              <button type="button" onClick={() => retry((n) => n + 1)}>
                다시 연결
              </button>
            </div>
          )}
          <Button type="submit" disabled={busy || !account || !!accountError}>
            {busy
              ? '스페이스를 만들고 있어요…'
              : !account && !accountError
                ? '계정을 확인하고 있어요…'
                : '스페이스 만들기'}
          </Button>
          <button
            className="pb-space-page-skip"
            type="button"
            onClick={() => router.push('/')}
          >
            {first ? '건너뛰기' : '취소'}
          </button>
        </fieldset>
      </form>
    </Onboarding>
  );
}
