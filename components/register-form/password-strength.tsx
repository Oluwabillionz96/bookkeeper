import { getPasswordStrength, passwordRules } from "@/libs/password";

const levels = [
  { label: "—", text: "text-[#626F66]", bar: "bg-[#C7CEC3]", percent: 0 },
  { label: "Weak", text: "text-[#A23226]", bar: "bg-[#B23A2E]", percent: 25 },
  { label: "Fair", text: "text-[#8A5A12]", bar: "bg-[#C08A2E]", percent: 50 },
  { label: "Good", text: "text-[#5A6A22]", bar: "bg-[#7C8C34]", percent: 75 },
  { label: "Strong", text: "text-[#1B6A4B]", bar: "bg-[#217A57]", percent: 100 },
] as const;

export function PasswordStrength({ value }: { value: string }) {
  const { metCount, score } = getPasswordStrength(value);
  const level = levels[score];

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-[#626F66]">Password strength</span>
        <span
          aria-live="polite"
          className={`text-[13px] font-medium ${level.text}`}
        >
          {level.label}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={score}
        aria-valuetext={
          value.length === 0
            ? "No password entered"
            : `${level.label}, ${metCount} of ${passwordRules.length} requirements met`
        }
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E1E6DB]"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${level.bar}`}
          style={{ width: `${level.percent}%` }}
        />
      </div>
    </div>
  );
}
