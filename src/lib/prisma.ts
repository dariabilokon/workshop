import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";
import {
  looksLikeLocalhostTemplate,
  normalizeDatabaseUrl,
} from "@/lib/database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPool(url: string): Pool {
  const connectionString = normalizeDatabaseUrl(url);
  const needsSsl =
    /neon\.tech|supabase\.co|render\.com|azure\.com/i.test(connectionString) ||
    connectionString.includes("sslmode=require");

  return new Pool({
    connectionString,
    max: 10,
    connectionTimeoutMillis: 15_000,
    ssl: needsSsl ? { rejectUnauthorized: true } : undefined,
  });
}

/**
 * Лінивий singleton: не звертається до DATABASE_URL при імпорті модуля.
 */
export function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  const url = process.env.DATABASE_URL;
  if (!url?.trim()) {
    throw new Error("DATABASE_URL is not set");
  }

  if (looksLikeLocalhostTemplate(url) && process.env.NODE_ENV === "development") {
    console.warn(
      "[prisma] DATABASE_URL вказує на localhost. Якщо має бути Neon — вставте рядок з консолі Neon у .env і збережіть файл (Cmd+S).",
    );
  }

  const pool = createPool(url);
  globalForPrisma.pgPool = pool;

  globalForPrisma.prisma = new PrismaClient({
    adapter: new PrismaPg(pool),
  });

  return globalForPrisma.prisma;
}
