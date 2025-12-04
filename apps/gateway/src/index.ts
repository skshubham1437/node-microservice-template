import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import yaml from "yamljs";
import path from "path";
import rateLimit from "express-rate-limit";
import { requestId, metricsMiddleware, metricsEndpoint } from "@repo/common";
import { createProxyMiddleware } from "http-proxy-middleware";
import { logger } from "@repo/logger";
import http from "http";
import { Server } from "socket.io";

const app = express();

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // limit each IP to 100 requests per windowMs
    message: "Too many requests from this IP, please try again later.",
});

app.use(limiter);
app.use(requestId);
app.use(metricsMiddleware);

const swaggerDocument = yaml.load(path.join(__dirname, "./swagger.yaml"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use(cors());
app.use(helmet());
app.use(morgan("dev"));

// Health check endpoints
app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", service: "gateway" });
});

app.get("/readiness", (req, res) => {
    res.status(200).json({ status: "ready", service: "gateway" });
});

app.get("/metrics", metricsEndpoint);

// API versioning
app.use(
    "/v1/auth",
    createProxyMiddleware({
        target: process.env.AUTH_SERVICE_URL || "http://localhost:3001",
        changeOrigin: true,
        pathRewrite: { "^/v1/auth": "/v1" },
    })
);

app.use(
    "/v1/users",
    createProxyMiddleware({
        target: process.env.USERS_SERVICE_URL || "http://localhost:3002",
        changeOrigin: true,
        pathRewrite: { "^/v1/users": "/v1" },
    })
);

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
});

io.on("connection", (socket) => {
    logger.info(`New client connected: ${socket.id}`);

    socket.on("disconnect", () => {
        logger.info(`Client disconnected: ${socket.id}`);
    });
});

// Start server
server.listen(PORT, () => {
    logger.info(`Gateway running on port ${PORT}`);
});

// Graceful shutdown
const shutdown = () => {
    logger.info("SIGTERM signal received: closing HTTP server");
    server.close(() => {
        logger.info("HTTP server closed");
        process.exit(0);
    });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
