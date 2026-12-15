import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { type Session, sessions } from "@/db/schema";

const SESSION_COOKIE = "session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function generateToken() {
  return randomBytes(32).toString("base64url");
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function readSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value;
}

async function writeSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

async function renewSession(session: Session, token: string) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db
    .update(sessions)
    .set({ expiresAt })
    .where(eq(sessions.tokenHash, session.tokenHash));

  await writeSessionCookie(token, expiresAt);

  return { ...session, expiresAt };
}

export async function createSession(userId: string) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db
    .insert(sessions)
    .values({ tokenHash: hashToken(token), userId, expiresAt });

  await writeSessionCookie(token, expiresAt);
}

async function loadSession() {
  const token = await readSessionToken();

  if (!token) {
    return null;
  }

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, hashToken(token)))
    .limit(1);

  if (!session || session.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  return { session, token };
}

export async function readSession() {
  const result = await loadSession();

  return result?.session ?? null;
}

export async function getSession() {
  const result = await loadSession();

  if (!result) {
    return null;
  }

  return renewSession(result.session, result.token);
}

export async function deleteSession() {
  const token = await readSessionToken();

  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }

  await clearSessionCookie();
}
