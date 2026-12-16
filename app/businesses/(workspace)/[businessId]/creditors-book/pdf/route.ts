import type { CreditorsFilters } from "@/libs/creditors";
import { logError, ValidationError } from "@/libs/errors";
import { createPdfResponse, pdfErrorResponse } from "@/libs/pdf/http";
import { readSession } from "@/libs/session";
import { exportCreditorsSummaryPdfByOwner } from "@/services/report-pdf";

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
    statusParam === "debit"
      ? statusParam
      : "all";
  const filters: CreditorsFilters = {
    from: url.searchParams.get("from") || null,
    to: url.searchParams.get("to") || null,
    supplier: url.searchParams.get("supplier") || "all",
    status,
  };

  try {
    const pdf = await exportCreditorsSummaryPdfByOwner({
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

    logError("Creditors summary PDF failed", error);
    return pdfErrorResponse(500, "Unable to generate PDF");
  }
}
