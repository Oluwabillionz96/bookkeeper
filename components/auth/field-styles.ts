const inputClass =
  "w-full min-h-11 rounded-lg border bg-surface px-3.5 py-2.5 text-base text-foreground outline-none transition placeholder:text-placeholder focus:ring-4";

export function fieldClass(hasError: boolean) {
  return `${inputClass} ${
    hasError
      ? "border-error focus:border-error focus:ring-error/10"
      : "border-border focus:border-primary focus:ring-primary/10"
  }`;
}
