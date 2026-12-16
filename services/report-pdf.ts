import {
  filterCashBookEntries,
  getCashBookTotals,
  type CashBookFilters,
} from "@/libs/cash-book";
import {
  getCreditorsAccountViews,
  getCreditorsTotals,
  type CreditorsFilters,
} from "@/libs/creditors";
import {
  getDebtorsAccountViews,
  getDebtorsTotals,
  type DebtorsFilters,
} from "@/libs/debtors";
import {
  buildCashBookPdfDocument,
  buildCreditorsSummaryPdfDocument,
  buildDebtorsSummaryPdfDocument,
  buildIncomeStatementPdfDocument,
  buildTrialBalancePdfDocument,
} from "@/libs/pdf/document-model";
import { renderReportPdf } from "@/libs/pdf/render-pdf";
import type { PdfExport } from "@/libs/pdf/http";
import { getCashBookByOwner } from "@/services/cash-book";
import { getCreditorsByOwner } from "@/services/creditors";
import { getDebtorsByOwner } from "@/services/debtors";
import { getIncomeStatementByOwner } from "@/services/income-statement";
import { getTrialBalanceByOwner } from "@/services/trial-balance";

export async function exportTrialBalancePdfByOwner({
  userId,
  businessId,
  asOf = null,
  includeZeroBalances = false,
  generatedAt,
}: {
  userId: string;
  businessId: string;
  asOf?: string | null;
  includeZeroBalances?: boolean;
  generatedAt?: Date;
}): Promise<PdfExport | null> {
  const report = await getTrialBalanceByOwner({
    userId,
    businessId,
    asOf,
    includeZeroBalances,
  });

  if (!report) {
    return null;
  }

  const model = buildTrialBalancePdfDocument(report, {
    generatedAt,
    includeZeroBalances,
  });
  const buffer = await renderReportPdf(model);

  return { buffer, filename: model.filename };
}

export async function exportIncomeStatementPdfByOwner({
  userId,
  businessId,
  from = null,
  to = null,
  generatedAt,
}: {
  userId: string;
  businessId: string;
  from?: string | null;
  to?: string | null;
  generatedAt?: Date;
}): Promise<PdfExport | null> {
  const report = await getIncomeStatementByOwner({
    userId,
    businessId,
    from,
    to,
  });

  if (!report) {
    return null;
  }

  const model = buildIncomeStatementPdfDocument(report, { generatedAt });
  const buffer = await renderReportPdf(model);

  return { buffer, filename: model.filename };
}

export async function exportCashBookPdfByOwner({
  userId,
  businessId,
  filters,
  generatedAt,
}: {
  userId: string;
  businessId: string;
  filters: CashBookFilters;
  generatedAt?: Date;
}): Promise<PdfExport | null> {
  const report = await getCashBookByOwner({ userId, businessId });

  if (!report) {
    return null;
  }

  const entries = filterCashBookEntries(report.entries, filters);
  const totals = getCashBookTotals(entries);
  const model = buildCashBookPdfDocument({
    report,
    entries,
    totals,
    filters,
    generatedAt,
  });
  const buffer = await renderReportPdf(model);

  return { buffer, filename: model.filename };
}

export async function exportDebtorsSummaryPdfByOwner({
  userId,
  businessId,
  filters,
  generatedAt,
}: {
  userId: string;
  businessId: string;
  filters: DebtorsFilters;
  generatedAt?: Date;
}): Promise<PdfExport | null> {
  const report = await getDebtorsByOwner({ userId, businessId });

  if (!report) {
    return null;
  }

  const views = getDebtorsAccountViews(report, filters);
  const totals = getDebtorsTotals(views);
  const model = buildDebtorsSummaryPdfDocument({
    report,
    views,
    totals,
    filters,
    generatedAt,
  });
  const buffer = await renderReportPdf(model);

  return { buffer, filename: model.filename };
}

export async function exportCreditorsSummaryPdfByOwner({
  userId,
  businessId,
  filters,
  generatedAt,
}: {
  userId: string;
  businessId: string;
  filters: CreditorsFilters;
  generatedAt?: Date;
}): Promise<PdfExport | null> {
  const report = await getCreditorsByOwner({ userId, businessId });

  if (!report) {
    return null;
  }

  const views = getCreditorsAccountViews(report, filters);
  const totals = getCreditorsTotals(views);
  const model = buildCreditorsSummaryPdfDocument({
    report,
    views,
    totals,
    filters,
    generatedAt,
  });
  const buffer = await renderReportPdf(model);

  return { buffer, filename: model.filename };
}
