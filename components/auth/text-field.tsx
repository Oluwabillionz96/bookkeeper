import { FieldError } from "./field-error";
import { fieldClass } from "./field-styles";

type TextFieldProps = {
  id: string;
  name: string;
  label: string;
  type?: "text" | "email" | "date";
  autoComplete?: string;
  placeholder?: string;
  prefix?: string;
  inputMode?: "text" | "decimal" | "numeric";
  describedBy?: string;
  required?: boolean;
  value: string;
  error?: string;
  className?: string;
  onBlur?: () => void;
  onChange: (value: string) => void;
};

export function TextField({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  placeholder,
  prefix,
  inputMode,
  describedBy,
  required = true,
  value,
  error,
  className,
  onBlur,
  onChange,
}: TextFieldProps) {
  const errorId = `${id}-error`;
  const descriptionIds = [error ? errorId : null, describedBy]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-label">
        {label}
      </label>
      <div className="relative mt-2">
        {prefix ? (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-muted">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          inputMode={inputMode}
          required={required}
          value={value}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionIds || undefined}
          className={`${fieldClass(Boolean(error))}${prefix ? " pl-8" : ""}`}
        />
      </div>
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}
