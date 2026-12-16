import { z } from "zod";

import {
  forbidsPaymentMethod,
  requiresCustomerAttribution,
  requiresPaymentMethod,
  requiresSupplierAttribution,
  transactionScenarioConfig,
} from "@/libs/transaction-scenarios";
import type { TransactionScenario } from "@/services/transaction";

const transactionScenarioValues = Object.keys(
  transactionScenarioConfig,
) as [TransactionScenario, ...TransactionScenario[]];

const interpretationStatuses = [
  "needs_clarification",
  "ready",
  "unsupported",
] as const;

const MAX_NAIRA_AMOUNT = Number.MAX_SAFE_INTEGER / 100;

export const MAX_INTERPRETED_TRANSACTIONS = 5;

export const transactionInterpretationStatusSchema = z.enum(
  interpretationStatuses,
);

export const transactionScenarioSchema = z.enum(transactionScenarioValues);

export const transactionPaymentMethodSchema = z.enum(["cash", "bank"]);

export const transactionAmountNairaSchema = z
  .number()
  .finite()
  .positive({ error: "Amount must be greater than zero" })
  .max(MAX_NAIRA_AMOUNT, { error: "Amount is too large" })
  .refine((amount) => {
    const kobo = amount * 100;
    return (
      Number.isSafeInteger(Math.round(kobo)) &&
      Math.abs(kobo - Math.round(kobo)) < 1e-6
    );
  }, "Amount must have at most two decimal places");

export const transactionDateSchema = z
  .string({ error: "Transaction date is required" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    error: "Transaction date must use YYYY-MM-DD format",
  })
  .refine(isValidCalendarDate, {
    error: "Transaction date must be a real calendar date",
  });

export const transactionDraftSchema = z
  .object({
    scenario: transactionScenarioSchema.nullable(),
    description: z
      .string()
      .trim()
      .min(1, { error: "Description cannot be empty" })
      .nullable(),
    amount: transactionAmountNairaSchema.nullable(),
    paymentMethod: transactionPaymentMethodSchema.nullable(),
    customerName: z
      .string()
      .trim()
      .min(1, { error: "Customer name cannot be empty" })
      .nullable(),
    supplierName: z
      .string()
      .trim()
      .min(1, { error: "Supplier name cannot be empty" })
      .nullable(),
    transactionDate: transactionDateSchema.nullable(),
  })
  .strict();

export const transactionDraftBatchSchema = z
  .object({
    drafts: z
      .array(transactionDraftSchema)
      .max(MAX_INTERPRETED_TRANSACTIONS),
  })
  .strict();

export const transactionInterpretationSchema = z
  .object({
    status: transactionInterpretationStatusSchema,
    drafts: z
      .array(transactionDraftSchema)
      .max(MAX_INTERPRETED_TRANSACTIONS),
    question: z
      .string()
      .trim()
      .min(1, { error: "A clarification question is required" })
      .nullable(),
    explanation: z
      .string()
      .trim()
      .min(1, { error: "An unsupported explanation is required" })
      .nullable(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.status === "ready") {
      if (value.drafts.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["drafts"],
          message: "At least one transaction is required",
        });
      }

      for (const [index, draft] of value.drafts.entries()) {
        for (const issue of getDraftIssues(draft)) {
          ctx.addIssue({
            code: "custom",
            path: ["drafts", index, issue.field],
            message:
              value.drafts.length > 1
                ? `Transaction ${index + 1}: ${issue.message}`
                : issue.message,
          });
        }
      }

      if (value.question !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["question"],
          message: "A ready interpretation cannot include a question",
        });
      }

      if (value.explanation !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["explanation"],
          message: "A ready interpretation cannot include an explanation",
        });
      }

      return;
    }

    if (value.status === "needs_clarification") {
      if (value.question === null) {
        ctx.addIssue({
          code: "custom",
          path: ["question"],
          message: "A clarification question is required",
        });
      }

      if (value.explanation !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["explanation"],
          message: "A clarification response cannot include an explanation",
        });
      }

      return;
    }

    if (value.explanation === null) {
      ctx.addIssue({
        code: "custom",
        path: ["explanation"],
        message: "An unsupported interpretation requires an explanation",
      });
    }

    if (value.question !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["question"],
        message: "An unsupported interpretation cannot include a question",
      });
    }
  });

export type TransactionInterpretationStatus = z.infer<
  typeof transactionInterpretationStatusSchema
>;
export type TransactionDraft = z.infer<typeof transactionDraftSchema>;
export type TransactionDraftBatch = z.infer<
  typeof transactionDraftBatchSchema
>;
export type TransactionInterpretation = z.infer<
  typeof transactionInterpretationSchema
>;

export function normalizeTransactionDraft(
  draft: Record<string, unknown> | null,
): Record<string, unknown> | null;
export function normalizeTransactionDraft(draft: unknown): unknown;
export function normalizeTransactionDraft(draft: unknown): unknown {
  if (
    draft === null ||
    typeof draft !== "object" ||
    Array.isArray(draft) ||
    "supplierName" in draft
  ) {
    return draft;
  }

  return { ...draft, supplierName: null };
}

export function normalizeTransactionDraftBatch(
  batch: unknown,
): { drafts: unknown[] } {
  if (Array.isArray(batch)) {
    return { drafts: batch.map((draft) => normalizeTransactionDraft(draft)) };
  }

  if (batch === null || typeof batch !== "object") {
    return { drafts: [] };
  }

  if ("drafts" in batch && Array.isArray(batch.drafts)) {
    return {
      drafts: batch.drafts.map((draft) => normalizeTransactionDraft(draft)),
    };
  }

  return { drafts: [normalizeTransactionDraft(batch)] };
}

export function parseStoredTransactionDrafts(
  batch: unknown,
): TransactionDraft[] {
  const parsed = transactionDraftBatchSchema.safeParse(
    normalizeTransactionDraftBatch(batch),
  );

  return parsed.success ? parsed.data.drafts : [];
}

export function parseReadyTransactionDrafts(
  batch: unknown,
): TransactionDraft[] | null {
  const parsed = transactionInterpretationSchema.safeParse({
    status: "ready",
    ...normalizeTransactionDraftBatch(batch),
    question: null,
    explanation: null,
  });

  return parsed.success ? parsed.data.drafts : null;
}

export function parseTransactionDateInput(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

export function nairaToKobo(amount: number) {
  const parsed = transactionAmountNairaSchema.safeParse(amount);

  if (!parsed.success) {
    throw new RangeError("Amount must be a positive Naira value");
  }

  return Math.round(parsed.data * 100);
}

function isValidCalendarDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getDraftIssues(draft: TransactionDraft) {
  const issues: Array<{
    field: keyof TransactionDraft;
    message: string;
  }> = [];

  if (draft.scenario === null) {
    issues.push({ field: "scenario", message: "Scenario is required" });
  }

  if (draft.description === null) {
    issues.push({ field: "description", message: "Description is required" });
  }

  if (draft.amount === null) {
    issues.push({ field: "amount", message: "Amount is required" });
  }

  if (draft.transactionDate === null) {
    issues.push({
      field: "transactionDate",
      message: "Transaction date is required",
    });
  }

  if (
    draft.scenario !== null &&
    requiresPaymentMethod(draft.scenario) &&
    draft.paymentMethod === null
  ) {
    issues.push({
      field: "paymentMethod",
      message: "Payment method is required for this scenario",
    });
  }

  if (
    draft.scenario !== null &&
    forbidsPaymentMethod(draft.scenario) &&
    draft.paymentMethod !== null
  ) {
    issues.push({
      field: "paymentMethod",
      message: "Payment method is not allowed for this scenario",
    });
  }

  if (
    draft.scenario !== null &&
    requiresCustomerAttribution(draft.scenario, draft.paymentMethod) &&
    draft.customerName === null
  ) {
    issues.push({
      field: "customerName",
      message: "Customer name is required for this transaction",
    });
  }

  if (
    draft.scenario !== null &&
    requiresSupplierAttribution(draft.scenario, draft.paymentMethod) &&
    draft.supplierName === null
  ) {
    issues.push({
      field: "supplierName",
      message: "Supplier name is required for this transaction",
    });
  }

  return issues;
}
