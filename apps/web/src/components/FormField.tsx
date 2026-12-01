import type { ReactNode } from 'react';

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
    <div className="pb-components-form-field-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {(error || help) && (
        <small id={id + '-message'} role={error ? 'alert' : undefined}>
          {error || help}
        </small>
      )}
    </div>
  );
}
