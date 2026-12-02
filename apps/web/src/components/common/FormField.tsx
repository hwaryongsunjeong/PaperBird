import { Children, isValidElement, type ReactNode } from 'react';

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
  const required = Children.toArray(children).some(
    (child) =>
      isValidElement<{ required?: boolean }>(child) && child.props.required,
  );
  return (
    <div className="pb-components-form-field-field">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="authRequired" aria-hidden>
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {(error || help) && (
        <small id={id + '-message'} role={error ? 'alert' : undefined}>
          {error || help}
        </small>
      )}
    </div>
  );
}
