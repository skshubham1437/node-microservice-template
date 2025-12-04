import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import { logger } from "@repo/logger";
import { errorHandler } from "@repo/common";
import { usersRouter } from "./routes/users";
import { validateEnv, requestId, requireAuth, metricsMiddleware, metricsEndpoint, cacheMiddleware } from "@repo/common";
import { z } from "zod";
import { prisma } from "@repo/database";

const app = express();

validateEnv(
    z.object({
        DATABASE_URL: z.string(),
        JWT_KEY: z.string(), // needed for JWT verification
        PORT: z.string().optional(),
    })
);

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
app.use(requestId);
app.use(metricsMiddleware);

// Health check endpoints
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", service: "users" });
});

app.get("/readiness", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({ status: "ready", service: "users" });
    } catch (error) {
        res.status(503).json({ status: "not ready", service: "users" });
    }
});

app.get("/metrics", metricsEndpoint);

// API v1 routes - protected with auth
app.use("/v1", requireAuth, usersRouter);
app.use(errorHandler);

const PORT = process.env.PORT || 3002;
const server = app.listen(PORT, () => {
    logger.info(`Users service running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
    logger.info("SIGTERM received, closing HTTP server");
    server.close(async () => {
        await prisma.$disconnect();
        logger.info("HTTP server closed and database disconnected");
        process.exit(0);
    });
});

process.on("SIGINT", async () => {
    logger.info("SIGINT received, closing HTTP server");
    server.close(async () => {
        await prisma.$disconnect();
        logger.info("HTTP server closed and database disconnected");
        process.exit(0);
    });
});
