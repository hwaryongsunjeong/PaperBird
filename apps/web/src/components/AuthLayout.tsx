import styled from '@emotion/styled';
import Image from 'next/image';
export const Layout = styled.main`
  height: 100vh;
  overflow: hidden;
  grid-template-rows: minmax(0, 1fr);
  display: grid;
  grid-template-columns: 1fr 1fr;
  @media (max-width: 760px) {
    height: 100dvh;
    grid-template-columns: 1fr;
    aside {
      display: none;
    }
  }
`;
export const Panel = styled.aside`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background:
    linear-gradient(to top, var(--pb-illustration-caption), transparent 38.5%),
    var(--illustration, url('/images/login.webp')) center / cover no-repeat
      var(--pb-illustration-paper);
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
export const Right = styled.section`
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  > * {
    flex: none;
    margin: auto;
    width: 100%;
  }
  padding: var(--pb-size-24);
  min-width: 0;
`;
export function Brand() {
  return (
    <strong>
      <Image src="/images/bird-emblem.webp" width={36} height={24} alt="" />
      PaperBird
    </strong>
  );
}
