import { fieldClass } from "@/components/auth/field-styles";
import type { DateRangeFilter } from "@/libs/date-filter";

type BookDateFilterFieldsProps = {
  idPrefix: string;
  filters: DateRangeFilter;
};

export function BookDateFilterFields({
  idPrefix,
  filters,
}: BookDateFilterFieldsProps) {
  const fromId = `${idPrefix}-from`;
  const toId = `${idPrefix}-to`;

  return (
    <>
      <div>
        <label
          htmlFor={fromId}
          className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
        >
          From
        </label>
        <input
          id={fromId}
          name="from"
          type="date"
          defaultValue={filters.from ?? ""}
          className={`${fieldClass(false)} mt-1.5`}
        />
      </div>
      <div>
        <label
          htmlFor={toId}
          className="block text-xs font-medium uppercase tracking-[0.12em] text-subtle"
        >
          To
        </label>
        <input
          id={toId}
          name="to"
          type="date"
          defaultValue={filters.to ?? ""}
          className={`${fieldClass(false)} mt-1.5`}
        />
      </div>
    </>
  );
}
