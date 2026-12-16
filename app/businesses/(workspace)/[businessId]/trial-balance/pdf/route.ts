import { logError, ValidationError } from "@/libs/errors";
import { createPdfResponse, pdfErrorResponse } from "@/libs/pdf/http";
import { readSession } from "@/libs/session";
import { resolveTrialBalanceAsOfDate } from "@/libs/trial-balance";
import { exportTrialBalancePdfByOwner } from "@/services/report-pdf";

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
  const asOf = resolveTrialBalanceAsOfDate(url.searchParams.get("asOf"));
  const showAll = url.searchParams.get("showAll");
  const includeZeroBalances = showAll === "1" || showAll === "true";

  try {
    const pdf = await exportTrialBalancePdfByOwner({
      userId: session.userId,
      businessId,
      asOf,
      includeZeroBalances,
    });

    if (!pdf) {
      return pdfErrorResponse(404, "Report not found");
    }

    return createPdfResponse(pdf);
  } catch (error) {
    if (error instanceof ValidationError) {
      return pdfErrorResponse(400, error.message);
    }

    logError("Trial balance PDF failed", error);
    return pdfErrorResponse(500, "Unable to generate PDF");
  }
}
