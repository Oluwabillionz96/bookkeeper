import { z } from "zod";

import { db } from "@/db";
import { businesses } from "@/db/schema";
import { getSession } from "@/libs/session";
import { createBusinessSchema } from "@/libs/zodSchema";

export async function POST(request: Request) {
  const session = await getSession();

  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createBusinessSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid request",
        issues: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const [business] = await db
      .insert(businesses)
      .values({ ownerId: session.userId, name: parsed.data.name })
      .returning();

    return Response.json({ business }, { status: 201 });
  } catch (error) {
    console.error("Business creation failed", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
