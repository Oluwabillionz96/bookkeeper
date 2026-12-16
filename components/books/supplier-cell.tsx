type SupplierCellProps = {
  supplierName: string | null | undefined;
  className?: string;
};

export function SupplierCell({
  supplierName,
  className = "whitespace-nowrap px-4 py-4",
}: SupplierCellProps) {
  return (
    <td className={className}>
      {supplierName ? (
        <span className="font-medium text-foreground">{supplierName}</span>
      ) : (
        <span className="text-subtle" aria-label="Supplier not specified">
          —
        </span>
      )}
    </td>
  );
}
