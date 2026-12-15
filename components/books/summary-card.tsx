import { formatNaira } from "@/libs/format";

type SummaryCardProps = {
  label: string;
  value: number;
  hint?: string;
  tone?: "default" | "received" | "paid";
  format?: "naira" | "count";
};

function getValueClass(tone: SummaryCardProps["tone"]) {
  if (tone === "received") {
    return "text-success-text";
  }

  if (tone === "paid") {
    return "text-error";
  }

  return "text-foreground";
}

export function SummaryCard({
  label,
  value,
  hint,
  tone = "default",
  format = "naira",
}: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-4">
      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
        {label}
      </dt>
      <dd
        className={`mt-2 font-display text-[1.45rem] leading-none tracking-[-0.01em] tabular-nums ${getValueClass(tone)}`}
      >
        {format === "count" ? value : formatNaira(value)}
      </dd>
      {hint ? <p className="mt-2 text-[11px] text-subtle">{hint}</p> : null}
    </div>
  );
}
