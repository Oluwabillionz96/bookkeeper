import { z } from "zod";

import { db } from "@/db";
import { businesses } from "@/db/schema";
import { initializeBusinessAccounts } from "@/libs/accounts";
import {
  AuthError,
  DBError,
  isAppError,
  ValidationError,
} from "@/libs/errors";
import {
  openingBalanceInputSchema,
  type OpeningBalanceInput,
} from "@/libs/opening-balance";
import {
  recordOpeningBalancesWithinTransaction,
  type OpeningBalanceResult,
} from "@/services/opening-balance";

export type CreateBusinessWithOpeningBalancesInput = {
  ownerId: string;
  name: string;
  openingBalances?: unknown;
};

export type CreateBusinessWithOpeningBalancesResult = {
  businessId: string;
  openingBalances: OpeningBalanceResult | null;
};

function parseOpeningBalances(value: unknown): OpeningBalanceInput | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("Invalid opening balance input", {
      openingBalances: ["Invalid opening balance input"],
    });
  }

  const parsed = openingBalanceInputSchema.safeParse({
    ...(value as Record<string, unknown>),
    businessId: "pending-business",
  });

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid opening balance input",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  return parsed.data;
}

export async function createBusinessWithOpeningBalances(
  input: CreateBusinessWithOpeningBalancesInput,
): Promise<CreateBusinessWithOpeningBalancesResult> {
  if (!input.ownerId) {
    throw new AuthError();
  }

  const parsedOpeningBalances = parseOpeningBalances(input.openingBalances);

  try {
    return await db.transaction(async (tx) => {
      const [business] = await tx
        .insert(businesses)
        .values({ ownerId: input.ownerId, name: input.name })
        .returning({ id: businesses.id });

      await initializeBusinessAccounts(business.id, tx);

      let openingBalances: OpeningBalanceResult | null = null;

      if (parsedOpeningBalances) {
        openingBalances = await recordOpeningBalancesWithinTransaction(
          { ...parsedOpeningBalances, businessId: business.id },
          tx,
          input.ownerId,
        );
      }

      return { businessId: business.id, openingBalances };
    });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to create business", {
      operation: "createBusinessWithOpeningBalances",
      cause: error,
    });
  }
}
