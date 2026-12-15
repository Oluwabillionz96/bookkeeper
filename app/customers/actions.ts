"use server";

import { updateTag } from "next/cache";

import type { Customer } from "@/db/schema";
import {
  AuthError,
  ConflictError,
  ForbiddenError,
  logError,
  ValidationError,
} from "@/libs/errors";
import { getSession } from "@/libs/session";
import { createCustomer as createCustomerService } from "@/services/customers";

export type CreateCustomerActionResult =
  | { status: "success"; customer: Customer }
  | { status: "unauthenticated" }
  | { status: "forbidden"; message: string }
  | { status: "invalid"; fieldErrors: Record<string, string[] | undefined> }
  | { status: "conflict"; message: string }
  | { status: "error"; message: string };

export async function createCustomer(
  input: unknown,
): Promise<CreateCustomerActionResult> {
  try {
    const session = await getSession();

    if (!session) {
      return { status: "unauthenticated" };
    }

    const customer = await createCustomerService(input, session.userId);

    updateTag(`customers:${customer.businessId}`);
    updateTag(`debtors:${customer.businessId}`);

    return { status: "success", customer };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: "invalid", fieldErrors: error.fieldErrors };
    }

    if (error instanceof AuthError) {
      return { status: "unauthenticated" };
    }

    if (error instanceof ForbiddenError) {
      return { status: "forbidden", message: error.message };
    }

    if (error instanceof ConflictError) {
      return { status: "conflict", message: error.message };
    }

    logError("Customer creation failed", error);
    return {
      status: "error",
      message:
        "The customer couldn't be saved because of a server error. Please try again.",
    };
  }
}
