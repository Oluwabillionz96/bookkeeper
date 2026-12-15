import { Check, Circle } from "lucide-react";

import { PasswordInput } from "@/components/auth/password-input";
import { passwordRules } from "@/libs/password";

import { PasswordStrength } from "./password-strength";

type PasswordFieldProps = {
  value: string;
  visible: boolean;
  error?: string;
  onChange: (value: string) => void;
  onToggle: () => void;
};

export function PasswordField({
  value,
  visible,
  error,
  onChange,
  onToggle,
}: PasswordFieldProps) {
  return (
    <div>
      <PasswordInput
        id="password"
        name="password"
        label="Password"
        value={value}
        autoComplete="new-password"
        visible={visible}
        error={error}
        describedBy="password-requirements"
        onChange={onChange}
        onToggle={onToggle}
      />

      <PasswordStrength value={value} />

      <ul
        id="password-requirements"
        className="mt-3 grid gap-1.5 sm:grid-cols-2"
      >
        {passwordRules.map((rule) => {
          const met = rule.test(value);

          return (
            <li
              key={rule.key}
              className={`flex items-center gap-1.5 text-[13px] ${
                met ? "text-[#1B6A4B]" : "text-[#626F66]"
              }`}
            >
              {met ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Circle
                  className="h-3.5 w-3.5 shrink-0 text-[#6F7D74]"
                  aria-hidden="true"
                />
              )}
              <span className="sr-only">{met ? "Met: " : "Not met: "}</span>
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
