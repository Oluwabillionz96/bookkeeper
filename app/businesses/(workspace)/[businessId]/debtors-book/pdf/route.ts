import type { DebtorsFilters } from "@/libs/debtors";
import { logError, ValidationError } from "@/libs/errors";
import { createPdfResponse, pdfErrorResponse } from "@/libs/pdf/http";
import { readSession } from "@/libs/session";
import { exportDebtorsSummaryPdfByOwner } from "@/services/report-pdf";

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
  const statusParam = url.searchParams.get("status");
  const status =
    statusParam === "outstanding" ||
    statusParam === "settled" ||
    statusParam === "credit"
      ? statusParam
      : "all";
  const filters: DebtorsFilters = {
    from: url.searchParams.get("from") || null,
    to: url.searchParams.get("to") || null,
    customer: url.searchParams.get("customer") || "all",
    status,
  };

  try {
    const pdf = await exportDebtorsSummaryPdfByOwner({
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

    logError("Debtors summary PDF failed", error);
    return pdfErrorResponse(500, "Unable to generate PDF");
  }
}
