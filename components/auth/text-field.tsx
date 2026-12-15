import { FieldError } from "./field-error";
import { fieldClass } from "./field-styles";

type TextFieldProps = {
  id: string;
  name: string;
  label: string;
  type?: "text" | "email";
  autoComplete?: string;
  value: string;
  error?: string;
  className?: string;
  onChange: (value: string) => void;
};

export function TextField({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  value,
  error,
  className,
  onChange,
}: TextFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-[#24382F]">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={fieldClass(Boolean(error))}
      />
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}
