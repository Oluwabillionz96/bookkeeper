import { Eye, EyeOff } from "lucide-react";

import { FieldError } from "./field-error";
import { fieldClass } from "./field-styles";

type PasswordInputProps = {
  id: string;
  name: string;
  label: string;
  value: string;
  autoComplete: string;
  visible: boolean;
  error?: string;
  describedBy?: string;
  noun?: string;
  onChange: (value: string) => void;
  onToggle: () => void;
};

export function PasswordInput({
  id,
  name,
  label,
  value,
  autoComplete,
  visible,
  error,
  describedBy,
  noun = "password",
  onChange,
  onToggle,
}: PasswordInputProps) {
  const errorId = `${id}-error`;
  const descriptionIds = [error ? errorId : null, describedBy]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[#24382F]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionIds || undefined}
          className={`${fieldClass(Boolean(error))} pr-11`}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${visible ? "Hide" : "Show"} ${noun}`}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#5C6B63] transition hover:bg-[#EEF1E9] hover:text-[#0E2B22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E2B22]/25"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}
