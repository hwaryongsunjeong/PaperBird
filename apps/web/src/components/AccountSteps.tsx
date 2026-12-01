import styled from '@emotion/styled';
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
  li:first-of-type b,
  [aria-current] b {
    background: var(--pb-brand);
    color: var(--pb-surface);
  }
`;
export function AccountSteps({ current }: { current: 1 | 2 }) {
  return (
    <Steps aria-label="가입 단계">
      <li aria-current={current === 1 ? 'step' : undefined}>
        <b>1</b>계정
      </li>
      <li aria-current={current === 2 ? 'step' : undefined}>
        <b>2</b>회사
      </li>
    </Steps>
  );
}
