import {
  buildTrialBalance,
  resolveTrialBalanceAsOfDate,
  type TrialBalance,
} from "@/libs/trial-balance";

import type { BookQueryInput } from "./book-query";
import { getGeneralLedgerByOwner } from "./general-ledger";

export type TrialBalanceQueryInput = BookQueryInput & {
  asOf?: string | null;
  includeZeroBalances?: boolean;
};

export async function getTrialBalanceByOwner({
  userId,
  businessId,
  asOf = null,
  includeZeroBalances = false,
}: TrialBalanceQueryInput): Promise<TrialBalance | null> {
  const ledger = await getGeneralLedgerByOwner({ userId, businessId });

  if (!ledger) {
    return null;
  }

  return buildTrialBalance({
    ledger,
    asOf: resolveTrialBalanceAsOfDate(asOf),
    includeZeroBalances,
  });
}
