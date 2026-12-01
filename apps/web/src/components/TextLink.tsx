import styled from '@emotion/styled';
import Link from 'next/link';
export const TextLink = styled(Link)`
  color: var(--pb-brand);
  font-weight: 600;
  text-decoration: none;
  &:hover {
    text-decoration: underline;
  }
`;
