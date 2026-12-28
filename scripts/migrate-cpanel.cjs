/* eslint-disable @typescript-eslint/no-require-imports */
const { loadEnvConfig } = require("@next/env");
const { drizzle } = require("drizzle-orm/node-postgres");
const { migrate } = require("drizzle-orm/node-postgres/migrator");
const { Pool } = require("pg");

async function main() {
  loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: "./migrations",
    });
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(
    "Proposal database migration failed.",
    error.code ?? error.name,
  );
  process.exitCode = 1;
});
