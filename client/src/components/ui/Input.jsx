import { useId } from 'react';

export function Input({
  label,
  hint,
  error,
  maxLength,
  value,
  multiline = false,
  rows = 4,
  id: providedId,
  className = '',
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;
  const Control = multiline ? 'textarea' : 'input';
  const length = typeof value === 'string' ? value.length : 0;

  return (
    <div className={`ui-field ${className}`.trim()}>
      {(label || maxLength) && (
        <div className="ui-field__label-row">
          {label && (
            <label className="ui-field__label" htmlFor={id}>
              {label}
            </label>
          )}
          {maxLength ? (
            <span className="ui-field__counter">
              {length}/{maxLength}
            </span>
          ) : null}
        </div>
      )}
      <Control
        id={id}
        className="ui-field__control"
        aria-invalid={Boolean(error)}
        maxLength={maxLength}
        value={value}
        {...(multiline ? { rows } : {})}
        {...props}
      />
      {error ? (
        <span className="ui-field__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="ui-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}
