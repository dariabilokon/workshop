import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Лінивий singleton: не звертається до DATABASE_URL при імпорті модуля
 * (важливо для `next build`, коли змінні можуть бути недоступні на етапі збору даних).
 */
export function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  globalForPrisma.prisma = new PrismaClient({
    adapter: new PrismaPg(url),
  });

  return globalForPrisma.prisma;
}
