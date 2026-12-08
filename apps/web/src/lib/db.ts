import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __ycdpPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient | null {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (!globalForPrisma.__ycdpPrisma) {
    globalForPrisma.__ycdpPrisma = new PrismaClient();
  }
  return globalForPrisma.__ycdpPrisma;
}
