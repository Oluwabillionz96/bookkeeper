"use server";

import { updateTag } from "next/cache";

import type { Supplier } from "@/db/schema";
import {
  AuthError,
  ConflictError,
  ForbiddenError,
  logError,
  ValidationError,
} from "@/libs/errors";
import { getSession } from "@/libs/session";
import { createSupplier as createSupplierService } from "@/services/suppliers";

export type CreateSupplierActionResult =
  | { status: "success"; supplier: Supplier }
  | { status: "unauthenticated" }
  | { status: "forbidden"; message: string }
  | { status: "invalid"; fieldErrors: Record<string, string[] | undefined> }
  | { status: "conflict"; message: string }
  | { status: "error"; message: string };

export async function createSupplier(
  input: unknown,
): Promise<CreateSupplierActionResult> {
  try {
    const session = await getSession();

    if (!session) {
      return { status: "unauthenticated" };
    }

    const supplier = await createSupplierService(input, session.userId);

    updateTag(`suppliers:${supplier.businessId}`);
    updateTag(`creditors:${supplier.businessId}`);

    return { status: "success", supplier };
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

    logError("Supplier creation failed", error);
    return {
      status: "error",
      message:
        "The supplier couldn't be saved because of a server error. Please try again.",
    };
  }
}
