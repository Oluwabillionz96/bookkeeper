import type { CashBookFilters } from "@/libs/cash-book";
import { logError, ValidationError } from "@/libs/errors";
import { createPdfResponse, pdfErrorResponse } from "@/libs/pdf/http";
import { readSession } from "@/libs/session";
import { exportCashBookPdfByOwner } from "@/services/report-pdf";

export async function GET(
  request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  const { businessId } = await context.params;
  const session = await readSession();

  if (!session) {
    return pdfErrorResponse(401, "Authentication required");
  }

  const url = new URL(request.url);
  const accountParam = url.searchParams.get("account");
  const account =
    accountParam === "cash" || accountParam === "bank" ? accountParam : "all";
  const moneyParam = url.searchParams.get("money");
  const money =
    moneyParam === "received" || moneyParam === "paid" ? moneyParam : "all";
  const filters: CashBookFilters = {
    from: url.searchParams.get("from") || null,
    to: url.searchParams.get("to") || null,
    account,
    money,
  };

  try {
    const pdf = await exportCashBookPdfByOwner({
      userId: session.userId,
      businessId,
      filters,
    });

    if (!pdf) {
      return pdfErrorResponse(404, "Report not found");
    }

    return createPdfResponse(pdf);
  } catch (error) {
    if (error instanceof ValidationError) {
      return pdfErrorResponse(400, error.message);
    }

    logError("Cash book PDF failed", error);
    return pdfErrorResponse(500, "Unable to generate PDF");
  }
}
