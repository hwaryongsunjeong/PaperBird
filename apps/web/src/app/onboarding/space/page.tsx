'use client';
import { useState } from 'react';
import { Onboarding } from '../Onboarding';
import { FormField } from '@/components/FormField';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
export default function Page() {
  const [created, setCreated] = useState('');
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
      {created ? (
        <p role="status">{created} 스페이스 미리보기가 준비됐어요.</p>
      ) : (
        <form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setCreated(String(data.get('space')).trim());
          }}
        >
          <FormField id="space" label="스페이스 이름">
            <Input
              id="space"
              name="space"
              required
              pattern=".*\S.*"
              placeholder="테트리스RPG"
            />
          </FormField>
          <FormField
            id="steam"
            label="Steam 상점 링크 (선택)"
            help="나중에 스페이스 설정에서 연결해도 돼요."
          >
            <Input
              id="steam"
              type="url"
              name="steam"
              aria-describedby="steam-message"
              placeholder="https://store.steampowered.com/app/…"
            />
          </FormField>
          <Button type="submit">스페이스 만들기</Button>
        </form>
      )}
    </Onboarding>
  );
}
