import { ValidationError } from "@/libs/errors";
import {
  buildIncomeStatement,
  resolveIncomeStatementPeriod,
  type IncomeStatement,
} from "@/libs/income-statement";

import type { BookQueryInput } from "./book-query";
import { getGeneralLedgerByOwner } from "./general-ledger";

export type IncomeStatementQueryInput = BookQueryInput & {
  from?: string | null;
  to?: string | null;
};

export async function getIncomeStatementByOwner({
  userId,
  businessId,
  from = null,
  to = null,
}: IncomeStatementQueryInput): Promise<IncomeStatement | null> {
  const ledger = await getGeneralLedgerByOwner({ userId, businessId });

  if (!ledger) {
    return null;
  }

  const period = resolveIncomeStatementPeriod({ from, to });

  if (!period.ok) {
    throw new ValidationError(period.message, period.fieldErrors);
  }

  return buildIncomeStatement({
    ledger,
    from: period.from,
    to: period.to,
  });
}
