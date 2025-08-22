// server/db/index.ts
import "dotenv/config"; // ensure .env is loaded even if parent forgot
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../schema"; // your TS schema exports

const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "NETLIF_DATABASE_URL (or DATABASE_URL) is missing. " +
    "Set it in /server/.env for local and in Netlify → Site settings → Environment variables for prod."
  );
}

const sql = neon(url);
export const db = drizzle(sql, { schema });

// handy re-export for types & tables
export * as tables from "../schema";
