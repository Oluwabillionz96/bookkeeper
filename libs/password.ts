export type PasswordRule = {
  key: string;
  label: string;
  message: string;
  test: (value: string) => boolean;
};

export const passwordRules: PasswordRule[] = [
  {
    key: "length",
    label: "At least 8 characters",
    message: "Password must be at least 8 characters",
    test: (value) => value.length >= 8,
  },
  {
    key: "lowercase",
    label: "A lowercase letter",
    message: "Password must include a lowercase letter",
    test: (value) => /[a-z]/.test(value),
  },
  {
    key: "uppercase",
    label: "An uppercase letter",
    message: "Password must include an uppercase letter",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    key: "number",
    label: "A number",
    message: "Password must include a number",
    test: (value) => /[0-9]/.test(value),
  },
  {
    key: "symbol",
    label: "A symbol",
    message: "Password must include a symbol",
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

export function getPasswordIssue(value: string): string | null {
  if (value.length === 0) {
    return "Password is required";
  }

  if (value.length > 128) {
    return "Password must be at most 128 characters";
  }

  return passwordRules.find((rule) => !rule.test(value))?.message ?? null;
}

export function getPasswordStrength(value: string) {
  const metCount = passwordRules.filter((rule) => rule.test(value)).length;
  const score =
    value.length === 0
      ? 0
      : metCount <= 2
        ? 1
        : metCount === 3
          ? 2
          : metCount === 4
            ? 3
            : 4;

  return { metCount, score };
}
