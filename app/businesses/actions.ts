"use server";

import { cacheLife, cacheTag, updateTag } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { businesses } from "@/db/schema";
import { initializeBusinessAccounts } from "@/libs/accounts";
import { logError } from "@/libs/errors";
import { getSession, readSession } from "@/libs/session";
import { createBusinessSchema } from "@/libs/zodSchema";

type CreateBusinessResult =
  | { status: "success" }
  | { status: "unauthenticated" }
  | { status: "invalid"; fieldErrors: { name?: string[] } }
  | { status: "error"; message: string };

export async function getBusinesses() {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  return getBusinessesByUserId(session.userId);
}

export async function createBusiness(input: {
  name: string;
}): Promise<CreateBusinessResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = createBusinessSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    await db.transaction(async (tx) => {
      const [business] = await tx
        .insert(businesses)
        .values({ ownerId: session.userId, name: parsed.data.name })
        .returning({ id: businesses.id });

      await initializeBusinessAccounts(business.id, tx);
    });

    updateTag(`businesses:${session.userId}`);

    return { status: "success" };
  } catch (error) {
    logError("Business creation failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

async function getBusinessesByUserId(userId: string) {
  "use cache";
  cacheTag(`businesses:${userId}`);
  cacheLife("minutes");

  return db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerId, userId))
    .orderBy(desc(businesses.createdAt));
}
