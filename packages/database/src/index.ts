import { PrismaClient } from "@prisma/client";

export * from "@prisma/client";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
    globalForPrisma.prisma ||
    new PrismaClient({
        log: ["query"],
        datasources: {
            db: {
                url: process.env.DATABASE_URL,
            },
        },
        // Connection pool configuration
        // @ts-ignore: Prisma client types don't expose internal connection pool options directly in constructor
        // but they are passed to the underlying engine.
        // For better control, use connection string parameters: ?connection_limit=10&pool_timeout=10
    });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
