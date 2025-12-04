import pino from "pino";

const transport = pino.transport({
    targets: [
        {
            target: "pino-pretty",
            options: {
                colorize: true,
            },
        },
        {
            target: "pino-loki",
            options: {
                batching: true,
                interval: 5,
                host: "http://localhost:3100",
                labels: { service: process.env.SERVICE_NAME || "unknown-service" },
            },
        },
    ],
});

export const logger = pino(transport);
