import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: [".env.local", ".env"], quiet: true });

// Neon's Vercel integration sets DATABASE_URL to the pooled endpoint;
// migrations want a direct session, which the unpooled one gives.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "DATABASE_URL is not set. Run the dev server once to create a database, or set it in .env.local. " +
      "On a Vercel preview it usually means the Neon integration could not create a database branch for it: see the README.",
  );
}

export default defineConfig({
  out: "./drizzle",
  schema: "./src/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: { url },
});
