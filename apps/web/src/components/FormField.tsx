import styled from '@emotion/styled';
import type { ReactNode } from 'react';
const Field = styled.div`
  display: grid;
  gap: var(--pb-size-4);
  label {
    font-size: var(--pb-size-13);
    font-weight: 600;
  }
  small {
    font-size: var(--pb-size-12);
    color: var(--pb-text-muted);
  }
  small[role='alert'] {
    color: var(--pb-warning);
  }
`;
export function FormField({
  id,
  label,
  error,
  help,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <Field>
      <label htmlFor={id}>{label}</label>
      {children}
      {(error || help) && (
        <small id={id + '-message'} role={error ? 'alert' : undefined}>
          {error || help}
        </small>
      )}
    </Field>
  );
}
