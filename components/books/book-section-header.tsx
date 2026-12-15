type BookSectionHeaderProps = {
  headingId: string;
  title: string;
  meta?: string;
};

export function BookSectionHeader({
  headingId,
  title,
  meta,
}: BookSectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2
        id={headingId}
        className="font-display text-[1.35rem] leading-tight tracking-[-0.01em]"
      >
        {title}
      </h2>
      {meta ? <p className="text-sm text-muted">{meta}</p> : null}
    </div>
  );
}
