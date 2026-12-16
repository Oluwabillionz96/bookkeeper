import { logError, ValidationError } from "@/libs/errors";
import { createPdfResponse, pdfErrorResponse } from "@/libs/pdf/http";
import { readSession } from "@/libs/session";
import { exportIncomeStatementPdfByOwner } from "@/services/report-pdf";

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
  const from = url.searchParams.get("from") || null;
  const to = url.searchParams.get("to") || null;

  try {
    const pdf = await exportIncomeStatementPdfByOwner({
      userId: session.userId,
      businessId,
      from,
      to,
    });

    if (!pdf) {
      return pdfErrorResponse(404, "Report not found");
    }

    return createPdfResponse(pdf);
  } catch (error) {
    if (error instanceof ValidationError) {
      return pdfErrorResponse(400, error.message);
    }

    logError("Income statement PDF failed", error);
    return pdfErrorResponse(500, "Unable to generate PDF");
  }
}
