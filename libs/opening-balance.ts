import { z } from "zod";

import { getTodayBusinessDateInput, parseBusinessDate } from "@/libs/business-date";
import { customerNameSchema } from "@/libs/customers";
import { supplierNameSchema } from "@/libs/suppliers";

export type NairaAmountParseResult =
  | { ok: true; kobo: number }
  | { ok: false; message: string };

const NAIRA_PATTERN = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/;
const MAX_SAFE_INTEGER_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

export function parseNairaAmountToKobo(value: unknown): NairaAmountParseResult {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return { ok: false, message: "Enter a valid Naira amount" };
    }

    if (value < 0) {
      return { ok: false, message: "Amount cannot be negative" };
    }

    return parseNairaStringToKobo(String(value));
  }

  if (typeof value !== "string") {
    return { ok: false, message: "Enter a valid Naira amount" };
  }

  const trimmed = value.trim();

  if (trimmed === "") {
    return { ok: false, message: "Enter a valid Naira amount" };
  }

  if (trimmed.startsWith("-")) {
    const unsigned = trimmed.slice(1);
    if (NAIRA_PATTERN.test(unsigned.replace(/,/g, ""))) {
      return { ok: false, message: "Amount cannot be negative" };
    }
  }

  return parseNairaStringToKobo(trimmed);
}

function parseNairaStringToKobo(value: string): NairaAmountParseResult {
  if (!NAIRA_PATTERN.test(value)) {
    return {
      ok: false,
      message: "Amount must be a Naira value with at most two decimal places",
    };
  }

  const normalized = value.replace(/,/g, "");
  const [wholePart, fractionPart = ""] = normalized.split(".");
  const kobo =
    BigInt(wholePart) * BigInt(100) +
    BigInt(fractionPart.padEnd(2, "0"));

  if (kobo > MAX_SAFE_INTEGER_BIGINT) {
    return { ok: false, message: "Amount is too large" };
  }

  return { ok: true, kobo: Number(kobo) };
}

const nairaAmountSchema = z.unknown().transform((value, ctx) => {
  const parsed = parseNairaAmountToKobo(value);

  if (!parsed.ok) {
    ctx.addIssue({
      code: "custom",
      message: parsed.message,
    });
    return z.NEVER;
  }

  return parsed.kobo;
});

const optionalBalanceSchema = z.preprocess((value) => {
  if (value === undefined || value === null) {
    return "0";
  }

  if (typeof value === "string" && value.trim() === "") {
    return "0";
  }

  return value;
}, nairaAmountSchema);

const openingDateSchema = z
  .string({ error: "Opening date is required" })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    error: "Opening date must use YYYY-MM-DD format",
  })
  .refine((value) => parseBusinessDate(value) !== null, {
    error: "Opening date must be a real calendar date",
  })
  .refine(
    (value) => {
      const date = parseBusinessDate(value);
      const today = parseBusinessDate(getTodayBusinessDateInput());

      return (
        date !== null && today !== null && date.getTime() <= today.getTime()
      );
    },
    { error: "Opening date cannot be in the future" },
  )
  .transform((value) => parseBusinessDate(value) as Date);

const customerOpeningBalanceSchema = z
  .object({
    name: customerNameSchema,
    amount: nairaAmountSchema,
  })
  .strict();

const supplierOpeningBalanceSchema = z
  .object({
    name: supplierNameSchema,
    amount: nairaAmountSchema,
  })
  .strict();

function addDuplicateNameIssues(
  entries: { name: string }[],
  path: "customers" | "suppliers",
  label: "Customer" | "Supplier",
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>();

  entries.forEach((entry, index) => {
    const key = entry.name.toLowerCase();

    if (seen.has(key)) {
      ctx.addIssue({
        code: "custom",
        path: [path, index, "name"],
        message: `Duplicate ${label.toLowerCase()} name: ${entry.name}`,
      });
      return;
    }

    seen.add(key);
  });
}

export const openingBalanceInputSchema = z
  .object({
    businessId: z
      .string({ error: "Business ID is required" })
      .trim()
      .min(1, { error: "Business ID is required" }),
    openingDate: openingDateSchema,
    cash: optionalBalanceSchema,
    bank: optionalBalanceSchema,
    customers: z.array(customerOpeningBalanceSchema).optional().default([]),
    suppliers: z.array(supplierOpeningBalanceSchema).optional().default([]),
  })
  .strict()
  .superRefine((data, ctx) => {
    addDuplicateNameIssues(data.customers, "customers", "Customer", ctx);
    addDuplicateNameIssues(data.suppliers, "suppliers", "Supplier", ctx);
  });

export type OpeningBalanceInput = z.output<typeof openingBalanceInputSchema>;
export type OpeningBalanceCustomerInput = OpeningBalanceInput["customers"][number];
export type OpeningBalanceSupplierInput = OpeningBalanceInput["suppliers"][number];
