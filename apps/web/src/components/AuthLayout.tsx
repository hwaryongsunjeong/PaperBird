import styled from '@emotion/styled';
import Image from 'next/image';
export const Layout = styled.main`
  --art-width: 50%;
  position: fixed;
  inset: 0;
  overflow: hidden;
  @media (max-width: 760px) {
    --art-width: 16%;
  }
`;
export const Panel = styled.aside`
  position: fixed;
  left: 0;
  bottom: 0;
  height: 100vh;
  width: var(--art-width);
  overflow: hidden;
  @media (max-width: 760px) {
    padding: 0;
    h2,
    p {
      display: none;
    }
  }
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background:
    linear-gradient(to top, var(--pb-illustration-caption), transparent 38.5%),
    var(--illustration, url('/images/login.webp')) center / cover no-repeat
      var(--pb-illustration-paper);
  @media (min-width: 761px) {
    padding: var(--pb-size-72);
  }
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
  position: absolute;
  inset: 0 0 0 var(--art-width);
  @media (max-width: 760px) {
    padding-inline: var(--pb-size-12);
  }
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
  padding-block: var(--pb-size-24);
  @media (min-width: 761px) {
    padding-inline: var(--pb-size-24);
  }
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
