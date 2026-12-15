import { getPasswordStrength, passwordRules } from "@/libs/password";

const levels = [
  { label: "—", text: "text-subtle", bar: "bg-border-strong", percent: 0 },
  { label: "Weak", text: "text-error", bar: "bg-error", percent: 25 },
  { label: "Fair", text: "text-warning", bar: "bg-warning", percent: 50 },
  { label: "Good", text: "text-positive", bar: "bg-positive", percent: 75 },
  { label: "Strong", text: "text-success-text", bar: "bg-success", percent: 100 },
] as const;

export function PasswordStrength({ value }: { value: string }) {
  const { metCount, score } = getPasswordStrength(value);
  const level = levels[score];

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-subtle">Password strength</span>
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
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${level.bar}`}
          style={{ width: `${level.percent}%` }}
        />
      </div>
    </div>
  );
}
