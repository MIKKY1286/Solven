import { forwardRef } from 'react';

export const InputField = forwardRef(function InputField(
  { label, error, hint, className = '', id, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="solven-label">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`solven-input ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-[#6B7299]">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
});

export const SelectField = forwardRef(function SelectField(
  { label, error, children, className = '', id, ...props },
  ref
) {
  const selectId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="solven-label">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={`solven-input ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
});

export const TextareaField = forwardRef(function TextareaField(
  { label, error, hint, className = '', rows = 4, id, ...props },
  ref
) {
  const textareaId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="solven-label">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        className={`solven-input resize-y ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-[#6B7299]">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
});
