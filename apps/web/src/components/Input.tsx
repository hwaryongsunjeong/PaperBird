import styled from '@emotion/styled';
export const Input = styled.input`
  width: 100%;
  height: var(--pb-size-48);
  border: 1px solid var(--pb-border);
  border-radius: var(--pb-size-12);
  padding: 0 var(--pb-size-14);
  color: var(--pb-text-primary);
  &:focus {
    border-color: var(--pb-text-primary);
  }
  &[aria-invalid='true'] {
    border-color: var(--pb-warning);
  }
  &:disabled {
    background: var(--pb-disabled-bg);
    color: var(--pb-text-disabled);
  }
`;
