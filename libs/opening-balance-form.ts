import {
  getTodayBusinessDateInput,
  parseBusinessDate,
} from "@/libs/business-date";
import { parseNairaAmountToKobo } from "@/libs/opening-balance";

export const OPENING_BALANCE_NAME_MAX_LENGTH = 120;

export type OpeningBalanceRowDraft = {
  id: string;
  name: string;
  amount: string;
};

export type OpeningBalanceDraft = {
  openingDate: string;
  cash: string;
  bank: string;
  customers: OpeningBalanceRowDraft[];
  suppliers: OpeningBalanceRowDraft[];
};

export type OpeningBalanceFieldErrors = {
  openingDate?: string[];
  cash?: string[];
  bank?: string[];
  customers?: string[];
  suppliers?: string[];
  form?: string[];
};

export type OpeningBalancePayload = {
  openingDate: string;
  cash: string;
  bank: string;
  customers: { name: string; amount: string }[];
  suppliers: { name: string; amount: string }[];
};

export type OpeningBalanceSummary = {
  cash: number;
  bank: number;
  receivables: number;
  payables: number;
  ownersCapital: number;
};

export function createEmptyOpeningBalanceRows(): OpeningBalanceRowDraft[] {
  return [];
}

function parseDraftAmount(value: string) {
  const trimmed = value.trim();

  if (trimmed === "") {
    return 0;
  }

  const parsed = parseNairaAmountToKobo(trimmed);

  return parsed.ok ? parsed.kobo : 0;
}

function sumRows(rows: OpeningBalanceRowDraft[]) {
  return rows.reduce((total, row) => total + parseDraftAmount(row.amount), 0);
}

export function getOpeningBalanceSummary(
  draft: OpeningBalanceDraft,
): OpeningBalanceSummary {
  const cash = parseDraftAmount(draft.cash);
  const bank = parseDraftAmount(draft.bank);
  const receivables = sumRows(draft.customers);
  const payables = sumRows(draft.suppliers);

  return {
    cash,
    bank,
    receivables,
    payables,
    ownersCapital: cash + bank + receivables - payables,
  };
}

function isBlankRow(row: OpeningBalanceRowDraft) {
  return row.name.trim() === "" && row.amount.trim() === "";
}

export function hasOpeningBalanceInput(draft: OpeningBalanceDraft) {
  return (
    draft.cash.trim() !== "" ||
    draft.bank.trim() !== "" ||
    draft.customers.some((row) => !isBlankRow(row)) ||
    draft.suppliers.some((row) => !isBlankRow(row))
  );
}

export function toOpeningBalancePayload(
  draft: OpeningBalanceDraft,
): OpeningBalancePayload {
  return {
    openingDate: draft.openingDate.trim(),
    cash: draft.cash.trim(),
    bank: draft.bank.trim(),
    customers: draft.customers
      .filter((row) => !isBlankRow(row))
      .map((row) => ({
        name: row.name.trim(),
        amount: row.amount.trim(),
      })),
    suppliers: draft.suppliers
      .filter((row) => !isBlankRow(row))
      .map((row) => ({
        name: row.name.trim(),
        amount: row.amount.trim(),
      })),
  };
}

function validateRows(
  rows: OpeningBalanceRowDraft[],
  label: "Customer" | "Supplier",
) {
  const trimmedRows = rows.filter((row) => !isBlankRow(row));
  const seenNames = new Set<string>();

  for (const row of trimmedRows) {
    const name = row.name.trim();
    const amount = row.amount.trim();

    if (!name) {
      return `${label} name is required`;
    }

    if (name.length > OPENING_BALANCE_NAME_MAX_LENGTH) {
      return `${label} name is too long`;
    }

    const normalizedName = name.toLowerCase();

    if (seenNames.has(normalizedName)) {
      return `Duplicate ${label.toLowerCase()} name: ${name}`;
    }

    seenNames.add(normalizedName);

    if (!amount) {
      return label === "Customer"
        ? `Enter an amount owed by ${name}`
        : `Enter an amount owed to ${name}`;
    }

    const parsed = parseNairaAmountToKobo(amount);

    if (!parsed.ok) {
      return parsed.message;
    }
  }

  return null;
}

export function validateOpeningBalanceDraft(
  draft: OpeningBalanceDraft,
  options: { requireBalance?: boolean } = {},
) {
  const errors: OpeningBalanceFieldErrors = {};
  const shouldValidateDate =
    hasOpeningBalanceInput(draft) || options.requireBalance === true;

  if (shouldValidateDate) {
    const openingDate = draft.openingDate.trim();
    const date = parseBusinessDate(openingDate);
    const today = parseBusinessDate(getTodayBusinessDateInput());

    if (!openingDate) {
      errors.openingDate = ["Choose an opening date"];
    } else if (!date) {
      errors.openingDate = ["Enter a valid opening date"];
    } else if (today && date.getTime() > today.getTime()) {
      errors.openingDate = ["Opening date cannot be in the future"];
    }
  }

  for (const key of ["cash", "bank"] as const) {
    const value = draft[key].trim();

    if (!value) {
      continue;
    }

    const parsed = parseNairaAmountToKobo(value);

    if (!parsed.ok) {
      errors[key] = [parsed.message];
    }
  }

  const customerIssue = validateRows(draft.customers, "Customer");

  if (customerIssue) {
    errors.customers = [customerIssue];
  }

  const supplierIssue = validateRows(draft.suppliers, "Supplier");

  if (supplierIssue) {
    errors.suppliers = [supplierIssue];
  }

  const summary = getOpeningBalanceSummary(draft);
  const hasNonZeroBalance =
    summary.cash > 0 ||
    summary.bank > 0 ||
    summary.receivables > 0 ||
    summary.payables > 0;

  if (
    options.requireBalance &&
    !hasNonZeroBalance &&
    Object.keys(errors).length === 0
  ) {
    errors.form = ["Enter at least one opening balance to continue"];
  }

  return {
    errors,
    hasNonBlankInput: hasOpeningBalanceInput(draft),
    hasErrors: Object.keys(errors).length > 0,
    payload: toOpeningBalancePayload(draft),
  };
}
