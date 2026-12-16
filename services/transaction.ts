import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  accounts,
  businesses,
  customers,
  journalEntries,
  journalEntryLines,
  suppliers,
  transactions,
  type Transaction,
} from "@/db/schema";
import {
  AppError,
  AuthError,
  DBError,
  ForbiddenError,
  isAppError,
  NotFoundError,
  ValidationError,
} from "@/libs/errors";
import { isBusinessDateOnly } from "@/libs/business-date";
import { formatNaira } from "@/libs/format";
import {
  forbidsPaymentMethod,
  getPaymentMethodRule,
  requiresCustomerAttribution,
  requiresPaymentMethod,
  requiresSupplierAttribution,
} from "@/libs/transaction-scenarios";

const transactionScenarios = [
  "cash_sale",
  "credit_sale",
  "cash_purchase",
  "credit_purchase",
  "business_expense",
  "customer_debt_repayment",
  "supplier_debt_payment",
  "owner_investment",
  "owner_withdrawal",
  "sales_return",
  "purchase_return",
] as const;

export type TransactionScenario = (typeof transactionScenarios)[number];

export const ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
  accountsReceivable: "1101",
  accountsPayable: "2001",
  ownersCapital: "3001",
  ownersDrawings: "3002",
  salesRevenue: "4001",
  salesReturns: "4002",
  purchases: "5001",
  purchaseReturns: "5002",
  businessExpenses: "5101",
} as const;

const TRANSACTION_TYPE_BY_SCENARIO = {
  cash_sale: "sale",
  credit_sale: "sale",
  cash_purchase: "purchase",
  credit_purchase: "purchase",
  business_expense: "expense",
  customer_debt_repayment: "customer_debt_repayment",
  supplier_debt_payment: "supplier_debt_payment",
  owner_investment: "owner_investment",
  owner_withdrawal: "owner_withdrawal",
  sales_return: "sales_return",
  purchase_return: "purchase_return",
} satisfies Record<TransactionScenario, Transaction["type"]>;

const recordTransactionBaseSchema = z.object({
  businessId: z.string().min(1, { error: "Business ID is required" }),
  description: z
    .string()
    .trim()
    .min(1, { error: "Description is required" }),
  amount: z
    .number()
    .finite()
    .int()
    .positive({ error: "Amount must be a positive integer in kobo" })
    .max(Number.MAX_SAFE_INTEGER, { error: "Amount is too large" })
    .refine(Number.isSafeInteger, { error: "Amount is too large" }),
  scenario: z.enum(transactionScenarios),
  transactionDate: z
    .date({ error: "Transaction date is required" })
    .refine(isBusinessDateOnly, {
      error: "Transaction date must be a calendar date without a time of day",
    }),
  paymentMethod: z.enum(["cash", "bank"]).optional(),
  customerId: z
    .string()
    .trim()
    .min(1, { error: "Customer ID cannot be empty" })
    .optional(),
  supplierId: z
    .string()
    .trim()
    .min(1, { error: "Supplier ID cannot be empty" })
    .optional(),
});

type RecordTransactionFields = z.infer<typeof recordTransactionBaseSchema>;

function validateTransactionScenario(
  value: RecordTransactionFields,
  ctx: z.RefinementCtx,
) {
  if (
    requiresPaymentMethod(value.scenario) &&
    value.paymentMethod === undefined
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["paymentMethod"],
      message: "A payment method is required for this scenario",
    });
  }

  if (
    forbidsPaymentMethod(value.scenario) &&
    value.paymentMethod !== undefined
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["paymentMethod"],
      message: "A payment method is not allowed for this scenario",
    });
  }

  if (
    requiresCustomerAttribution(value.scenario, value.paymentMethod) &&
    value.customerId === undefined
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["customerId"],
      message: "A customer is required for this transaction",
    });
  }

  if (
    requiresSupplierAttribution(value.scenario, value.paymentMethod) &&
    value.supplierId === undefined
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["supplierId"],
      message: "A supplier is required for this transaction",
    });
  }
}

export const recordTransactionSchema =
  recordTransactionBaseSchema.superRefine(validateTransactionScenario);

const recordTransactionWithSourceSchema = recordTransactionBaseSchema
  .extend({
    source: z.enum(["manual", "ai"]),
  })
  .superRefine(validateTransactionScenario);

export type RecordTransactionInput = z.infer<
  typeof recordTransactionWithSourceSchema
>;

export type TransactionDb = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

async function getCustomerOutstandingBalance(
  tx: TransactionDb,
  businessId: string,
  customerId: string,
) {
  const [row] = await tx
    .select({
      debit:
        sql<number>`coalesce(sum(${journalEntryLines.debit}), 0)`.mapWith(
          Number,
        ),
      credit:
        sql<number>`coalesce(sum(${journalEntryLines.credit}), 0)`.mapWith(
          Number,
        ),
    })
    .from(journalEntryLines)
    .innerJoin(
      journalEntries,
      eq(journalEntryLines.journalEntryId, journalEntries.id),
    )
    .innerJoin(transactions, eq(journalEntries.transactionId, transactions.id))
    .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
    .where(
      and(
        eq(journalEntries.businessId, businessId),
        eq(transactions.businessId, businessId),
        eq(accounts.businessId, businessId),
        eq(transactions.customerId, customerId),
        eq(accounts.code, ACCOUNT_CODES.accountsReceivable),
      ),
    );

  return (row?.debit ?? 0) - (row?.credit ?? 0);
}

async function getSupplierOutstandingBalance(
  tx: TransactionDb,
  businessId: string,
  supplierId: string,
) {
  const [row] = await tx
    .select({
      debit:
        sql<number>`coalesce(sum(${journalEntryLines.debit}), 0)`.mapWith(
          Number,
        ),
      credit:
        sql<number>`coalesce(sum(${journalEntryLines.credit}), 0)`.mapWith(
          Number,
        ),
    })
    .from(journalEntryLines)
    .innerJoin(
      journalEntries,
      eq(journalEntryLines.journalEntryId, journalEntries.id),
    )
    .innerJoin(transactions, eq(journalEntries.transactionId, transactions.id))
    .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
    .where(
      and(
        eq(journalEntries.businessId, businessId),
        eq(transactions.businessId, businessId),
        eq(accounts.businessId, businessId),
        eq(transactions.supplierId, supplierId),
        eq(accounts.code, ACCOUNT_CODES.accountsPayable),
      ),
    );

  return (row?.credit ?? 0) - (row?.debit ?? 0);
}

type JournalPosting = {
  debitCode: string;
  creditCode: string;
};

type JournalPostingTemplate =
  | {
      paymentSide: "debit";
      creditCode: string;
      paymentFallbackCode?: string;
    }
  | {
      paymentSide: "credit";
      debitCode: string;
      paymentFallbackCode?: string;
    };

const JOURNAL_POSTING_BY_SCENARIO: Record<
  TransactionScenario,
  JournalPostingTemplate
> = {
  cash_sale: {
    paymentSide: "debit",
    creditCode: ACCOUNT_CODES.salesRevenue,
  },
  credit_sale: {
    paymentSide: "debit",
    creditCode: ACCOUNT_CODES.salesRevenue,
    paymentFallbackCode: ACCOUNT_CODES.accountsReceivable,
  },
  cash_purchase: {
    paymentSide: "credit",
    debitCode: ACCOUNT_CODES.purchases,
  },
  credit_purchase: {
    paymentSide: "credit",
    debitCode: ACCOUNT_CODES.purchases,
    paymentFallbackCode: ACCOUNT_CODES.accountsPayable,
  },
  business_expense: {
    paymentSide: "credit",
    debitCode: ACCOUNT_CODES.businessExpenses,
  },
  customer_debt_repayment: {
    paymentSide: "debit",
    creditCode: ACCOUNT_CODES.accountsReceivable,
  },
  supplier_debt_payment: {
    paymentSide: "credit",
    debitCode: ACCOUNT_CODES.accountsPayable,
  },
  owner_investment: {
    paymentSide: "debit",
    creditCode: ACCOUNT_CODES.ownersCapital,
  },
  owner_withdrawal: {
    paymentSide: "credit",
    debitCode: ACCOUNT_CODES.ownersDrawings,
  },
  sales_return: {
    paymentSide: "credit",
    debitCode: ACCOUNT_CODES.salesReturns,
    paymentFallbackCode: ACCOUNT_CODES.accountsReceivable,
  },
  purchase_return: {
    paymentSide: "debit",
    creditCode: ACCOUNT_CODES.purchaseReturns,
    paymentFallbackCode: ACCOUNT_CODES.accountsPayable,
  },
} satisfies Record<TransactionScenario, JournalPostingTemplate>;

function getCashOrBankCode(
  paymentMethod: RecordTransactionInput["paymentMethod"],
) {
  if (paymentMethod === "cash") {
    return ACCOUNT_CODES.cash;
  }

  if (paymentMethod === "bank") {
    return ACCOUNT_CODES.bank;
  }

  throw new ValidationError("A payment method is required for this scenario", {
    paymentMethod: ["Payment method is required"],
  });
}

function getJournalPosting(input: RecordTransactionInput): JournalPosting {
  const template = JOURNAL_POSTING_BY_SCENARIO[input.scenario];

  if (!template) {
    throw new ValidationError("Unsupported transaction scenario");
  }

  const paymentMethodRule = getPaymentMethodRule(input.scenario);
  let paymentOrFallbackCode: string;

  if (paymentMethodRule === "required") {
    paymentOrFallbackCode = getCashOrBankCode(input.paymentMethod);
  } else if (paymentMethodRule === "optional" && input.paymentMethod) {
    paymentOrFallbackCode = getCashOrBankCode(input.paymentMethod);
  } else {
    if (!template.paymentFallbackCode) {
      throw new ValidationError(
        `No non-payment account is configured for scenario "${input.scenario}"`,
      );
    }

    paymentOrFallbackCode = template.paymentFallbackCode;
  }

  if (template.paymentSide === "debit") {
    return {
      debitCode: paymentOrFallbackCode,
      creditCode: template.creditCode,
    };
  }

  return {
    debitCode: template.debitCode,
    creditCode: paymentOrFallbackCode,
  };
}

export async function recordTransaction(
  input: RecordTransactionInput,
  userId: string,
) {
  try {
    return await db.transaction((tx) =>
      recordTransactionWithinTransaction(input, tx, userId),
    );
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to record transaction", {
      operation: "recordTransaction",
      cause: error,
    });
  }
}

export async function recordTransactionWithinTransaction(
  input: RecordTransactionInput,
  tx: TransactionDb,
  userId: string,
) {
  if (!userId) {
    throw new AuthError();
  }

  const parsed = recordTransactionWithSourceSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid transaction input",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const data = parsed.data;
  const posting = getJournalPosting(data);

  const [business] = await tx
    .select({ id: businesses.id })
    .from(businesses)
    .where(
      and(
        eq(businesses.id, data.businessId),
        eq(businesses.ownerId, userId),
      ),
    )
    .limit(1);

  if (!business) {
    throw new ForbiddenError("Business not found or access denied");
  }

  const requiredCodes = [posting.debitCode, posting.creditCode];
  const accountRows = await tx
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.businessId, data.businessId),
        inArray(accounts.code, requiredCodes),
      ),
    );

  const accountByCode = new Map(
    accountRows.map((account) => [account.code, account]),
  );
  const debitAccount = accountByCode.get(posting.debitCode);
  const creditAccount = accountByCode.get(posting.creditCode);

  if (!debitAccount || !creditAccount) {
    const missingCodes = requiredCodes.filter(
      (code) => !accountByCode.has(code),
    );

    throw new NotFoundError(
      `Missing required accounts for this business: ${missingCodes.join(", ")}`,
    );
  }

  if (data.customerId) {
    const [customer] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(
          eq(customers.id, data.customerId),
          eq(customers.businessId, data.businessId),
        ),
      )
      .limit(1);

    if (!customer) {
      throw new ValidationError("Customer not found for this business", {
        customerId: ["Select a customer that belongs to this business"],
      });
    }

    if (data.scenario === "customer_debt_repayment") {
      const outstandingBalance = await getCustomerOutstandingBalance(
        tx,
        data.businessId,
        data.customerId,
      );

      if (data.amount > outstandingBalance) {
        const message =
          outstandingBalance <= 0
            ? "This customer has no outstanding balance to repay."
            : `Repayment (${formatNaira(data.amount)}) exceeds this customer's outstanding balance (${formatNaira(outstandingBalance)}).`;

        throw new ValidationError(message, {
          amount: [message],
        });
      }
    }
  }

  if (data.supplierId) {
    const [supplier] = await tx
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(
        and(
          eq(suppliers.id, data.supplierId),
          eq(suppliers.businessId, data.businessId),
        ),
      )
      .limit(1);

    if (!supplier) {
      throw new ValidationError("Supplier not found for this business", {
        supplierId: ["Select a supplier that belongs to this business"],
      });
    }

    if (data.scenario === "supplier_debt_payment") {
      const outstandingBalance = await getSupplierOutstandingBalance(
        tx,
        data.businessId,
        data.supplierId,
      );

      if (data.amount > outstandingBalance) {
        const message =
          outstandingBalance <= 0
            ? "This supplier has no outstanding balance to pay."
            : `Payment (${formatNaira(data.amount)}) exceeds this supplier's outstanding balance (${formatNaira(outstandingBalance)}).`;

        throw new ValidationError(message, {
          amount: [message],
        });
      }
    }
  }

  const [transaction] = await tx
    .insert(transactions)
    .values({
      businessId: data.businessId,
      customerId: data.customerId ?? null,
      supplierId: data.supplierId ?? null,
      description: data.description,
      amount: data.amount,
      type: TRANSACTION_TYPE_BY_SCENARIO[data.scenario],
      transactionDate: data.transactionDate,
      source: data.source,
    })
    .returning();

  const [journalEntry] = await tx
    .insert(journalEntries)
    .values({
      businessId: data.businessId,
      transactionId: transaction.id,
    })
    .returning();

  const journalEntryLinesResult = await tx
    .insert(journalEntryLines)
    .values([
      {
        journalEntryId: journalEntry.id,
        accountId: debitAccount.id,
        debit: data.amount,
        credit: 0,
      },
      {
        journalEntryId: journalEntry.id,
        accountId: creditAccount.id,
        debit: 0,
        credit: data.amount,
      },
    ])
    .returning();

  const totalDebit = journalEntryLinesResult.reduce(
    (total, line) => total + line.debit,
    0,
  );
  const totalCredit = journalEntryLinesResult.reduce(
    (total, line) => total + line.credit,
    0,
  );

  if (totalDebit !== totalCredit) {
    throw new AppError("Journal entry is not balanced", {
      code: "UNBALANCED_JOURNAL_ENTRY",
    });
  }

  return {
    transaction,
    journalEntry,
    journalEntryLines: journalEntryLinesResult,
  };
}
