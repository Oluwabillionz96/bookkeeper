type CustomerCellProps = {
  customerName: string | null | undefined;
  className?: string;
};

export function CustomerCell({
  customerName,
  className = "whitespace-nowrap px-4 py-4",
}: CustomerCellProps) {
  return (
    <td className={className}>
      {customerName ? (
        <span className="font-medium text-foreground">{customerName}</span>
      ) : (
        <span className="text-subtle" aria-label="Customer not specified">
          —
        </span>
      )}
    </td>
  );
}
