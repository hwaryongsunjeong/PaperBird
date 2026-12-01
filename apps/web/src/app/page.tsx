'use client';
import { useSyncExternalStore } from 'react';
import styled from '@emotion/styled';
import { TextLink } from '@/components/TextLink';
import { colors, readSpace } from './onboarding/space/preview';
const Main = styled.main`
  max-width: 760px;
  margin: auto;
  padding: var(--pb-size-32);
  section {
    overflow-wrap: anywhere;
    border: 1px solid var(--pb-border);
    border-radius: var(--pb-size-18);
    padding: var(--pb-size-24);
  }
  section span {
    display: inline-grid;
    place-items: center;
    border-radius: var(--pb-size-12);
    width: var(--pb-size-48);
    height: var(--pb-size-48);
    color: var(--pb-surface);
    margin-right: var(--pb-size-12);
  }
`;
const subscribe = () => () => {};
export default function Home() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const space = ready ? readSpace() : null;
  return (
    <Main>
      <h1>홈</h1>
      <h2>내 스페이스</h2>
      {ready &&
        (space ? (
          <section>
            <span aria-hidden style={{ background: colors[space.color] }}>
              {Array.from(space.name).slice(0, 2).join('')}
            </span>
            {space.name}
          </section>
        ) : (
          <section>
            <p>아직 스페이스가 없어요</p>
            <TextLink href="/onboarding/space">스페이스 만들기</TextLink>
          </section>
        ))}
    </Main>
  );
}
