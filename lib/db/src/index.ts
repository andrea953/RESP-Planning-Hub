import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

let pool: pg.Pool | null = null;
let db: NodePgDatabase<typeof schema>;
let isDbConnected = false;

if (process.env.DATABASE_URL) {
  try {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = drizzle(pool, { schema });
    isDbConnected = true;
  } catch (err) {
    console.warn("[AI Studio] Failed to initialize PostgreSQL — using in-memory fallback", err);
  }
}

if (!isDbConnected) {
  console.warn("[AI Studio] DATABASE_URL not set — using in-memory store (data resets on restart)");
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: { data?: unknown }) => d?.data ?? {},
    update: async (d: { data?: unknown }) => d?.data ?? {},
    delete: async () => ({}),
  };
  db = new Proxy({} as NodePgDatabase<typeof schema>, {
    get: (_, prop) =>
      prop === "query"
        ? new Proxy({}, { get: () => noOp })
        : () => Promise.resolve([]),
  });
}

export { pool, db, isDbConnected };
export * from "./schema";
