import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  accounts,
  businesses,
  journalEntries,
  journalEntryLines,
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
import {
  forbidsPaymentMethod,
  requiresPaymentMethod,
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

export type RecordTransactionInput = Pick<
  Transaction,
  "businessId" | "description" | "amount" | "transactionDate"
> & {
  scenario: TransactionScenario;
  paymentMethod?: "cash" | "bank";
};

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

export const recordTransactionSchema = z
  .object({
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
    transactionDate: z.date({ error: "Transaction date is required" }),
    paymentMethod: z.enum(["cash", "bank"]).optional(),
  })
  .superRefine((value, ctx) => {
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
  });

export type TransactionDb = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

type JournalPosting = {
  debitCode: string;
  creditCode: string;
};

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
  switch (input.scenario) {
    case "cash_sale":
      return {
        debitCode: getCashOrBankCode(input.paymentMethod),
        creditCode: ACCOUNT_CODES.salesRevenue,
      };
    case "credit_sale":
      return {
        debitCode: ACCOUNT_CODES.accountsReceivable,
        creditCode: ACCOUNT_CODES.salesRevenue,
      };
    case "cash_purchase":
      return {
        debitCode: ACCOUNT_CODES.purchases,
        creditCode: getCashOrBankCode(input.paymentMethod),
      };
    case "credit_purchase":
      return {
        debitCode: ACCOUNT_CODES.purchases,
        creditCode: ACCOUNT_CODES.accountsPayable,
      };
    case "business_expense":
      return {
        debitCode: ACCOUNT_CODES.businessExpenses,
        creditCode: getCashOrBankCode(input.paymentMethod),
      };
    case "customer_debt_repayment":
      return {
        debitCode: getCashOrBankCode(input.paymentMethod),
        creditCode: ACCOUNT_CODES.accountsReceivable,
      };
    case "supplier_debt_payment":
      return {
        debitCode: ACCOUNT_CODES.accountsPayable,
        creditCode: getCashOrBankCode(input.paymentMethod),
      };
    case "owner_investment":
      return {
        debitCode: getCashOrBankCode(input.paymentMethod),
        creditCode: ACCOUNT_CODES.ownersCapital,
      };
    case "owner_withdrawal":
      return {
        debitCode: ACCOUNT_CODES.ownersDrawings,
        creditCode: getCashOrBankCode(input.paymentMethod),
      };
    case "sales_return":
      return {
        debitCode: ACCOUNT_CODES.salesReturns,
        creditCode: input.paymentMethod
          ? getCashOrBankCode(input.paymentMethod)
          : ACCOUNT_CODES.accountsReceivable,
      };
    case "purchase_return":
      return {
        debitCode: input.paymentMethod
          ? getCashOrBankCode(input.paymentMethod)
          : ACCOUNT_CODES.accountsPayable,
        creditCode: ACCOUNT_CODES.purchaseReturns,
      };
    default:
      throw new ValidationError("Unsupported transaction scenario");
  }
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

  const parsed = recordTransactionSchema.safeParse(input);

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

  const [transaction] = await tx
    .insert(transactions)
    .values({
      businessId: data.businessId,
      description: data.description,
      amount: data.amount,
      type: TRANSACTION_TYPE_BY_SCENARIO[data.scenario],
      transactionDate: data.transactionDate,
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
