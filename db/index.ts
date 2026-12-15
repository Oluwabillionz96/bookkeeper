import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

const client = createClient({
  url: process.env.BOOKKEEPER_DB_URL!,
  authToken: process.env.BOOKKEEPER_DB_AUTHTOKEN!,
});

export const db = drizzle({ client });
