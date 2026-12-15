import { argon2id, hash } from "argon2";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/libs/session";
import { registerSchema } from "@/libs/zodSchema";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid request",
        issues: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, email, password } = parsed.data;

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return Response.json(
        { error: "Email already registered" },
        { status: 409 },
      );
    }

    const passwordHash = await hash(password, { type: argon2id });

    const [user] = await db
      .insert(users)
      .values({ name, email, passwordHash })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        createdAt: users.createdAt,
      });

    await createSession(user.id);

    return Response.json({ user }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return Response.json(
        { error: "Email already registered" },
        { status: 409 },
      );
    }

    console.error("Registration failed", error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}

function isUniqueViolation(error: unknown) {
  let current: unknown = error;

  while (current instanceof Error) {
    const { code, extendedCode, message } = current as Error & {
      code?: string;
      extendedCode?: string;
    };

    if (
      code === "SQLITE_CONSTRAINT_UNIQUE" ||
      extendedCode === "SQLITE_CONSTRAINT_UNIQUE" ||
      message.includes("UNIQUE constraint failed: users.email")
    ) {
      return true;
    }

    current = current.cause;
  }

  return false;
}
