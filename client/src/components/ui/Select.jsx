import { useId } from 'react';

export function Select({
  label,
  hint,
  error,
  options = [],
  placeholder,
  id: providedId,
  className = '',
  children,
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <div className={`ui-field ${className}`.trim()}>
      {label && (
        <label className="ui-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <select id={id} className="ui-field__control" aria-invalid={Boolean(error)} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(opt =>
          typeof opt === 'string' ? (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ) : (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          )
        )}
        {children}
      </select>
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
