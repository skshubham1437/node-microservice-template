import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import { logger } from "@repo/logger";
import { errorHandler, metricsMiddleware, metricsEndpoint } from "@repo/common";
import { authRouter } from "./routes/auth";
import { validateEnv } from "@repo/common";
import { z } from "zod";
import { prisma } from "@repo/database";
import { EventBus } from "@repo/events";

const app = express();

validateEnv(
    z.object({
        JWT_KEY: z.string(),
        DATABASE_URL: z.string(),
        PORT: z.string().optional(),
    })
);

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
app.use(metricsMiddleware);

// Health check endpoints
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", service: "auth" });
});

app.get("/readiness", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({ status: "ready", service: "auth" });
    } catch (error) {
        res.status(503).json({ status: "not ready", service: "auth" });
    }
});

app.get("/metrics", metricsEndpoint);

// API v1 routes
app.use("/v1", authRouter);
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

const start = async () => {
    try {
        await EventBus.getInstance().connect(process.env.RABBITMQ_URL || "amqp://localhost");
        const server = app.listen(PORT, () => {
            logger.info(`Auth service running on port ${PORT}`);
        });

        // Graceful shutdown
        const shutdown = async () => {
            logger.info("SIGTERM/SIGINT received, closing HTTP server");
            server.close(async () => {
                await prisma.$disconnect();
                logger.info("HTTP server closed and database disconnected");
                process.exit(0);
            });
        };

        process.on("SIGTERM", shutdown);
        process.on("SIGINT", shutdown);
    } catch (error) {
        logger.error(error, "Failed to start Auth Service");
        process.exit(1);
    }
};

start();
