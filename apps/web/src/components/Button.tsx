import styled from '@emotion/styled';
export const Button = styled.button<{
  variant?: 'primary' | 'ghost' | 'danger';
}>(({ variant = 'primary' }) => ({
  height: 'var(--pb-size-44)',
  borderRadius: 'var(--pb-size-12)',
  fontWeight: 600,
  cursor: 'pointer',
  background: variant === 'primary' ? 'var(--pb-brand)' : 'var(--pb-surface)',
  color:
    variant === 'primary'
      ? 'var(--pb-surface)'
      : variant === 'danger'
        ? 'var(--pb-warning)'
        : 'var(--pb-text-secondary)',
  border:
    '1px solid ' +
    (variant === 'danger'
      ? 'var(--pb-warning)'
      : variant === 'ghost'
        ? 'var(--pb-border)'
        : 'transparent'),
  '&:disabled': {
    background: 'var(--pb-disabled-bg)',
    color: 'var(--pb-text-disabled)',
    cursor: 'default',
  },
}));
