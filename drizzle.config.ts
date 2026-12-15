import {defineConfig} from "drizzle-kit"
import { loadEnvConfig } from "@next/env"

loadEnvConfig(process.cwd())

export default defineConfig({
  schema:"./db/schema.ts",
  out:"./drizzle",
  dialect:"turso",
  dbCredentials:{
    url: process.env.BOOKKEEPER_DB_URL!,
    authToken: process.env.BOOKKEEPER_DB_AUTHTOKEN!
  }
})
