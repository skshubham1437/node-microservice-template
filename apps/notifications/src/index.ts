import "dotenv/config";
import express from "express";
import { logger } from "@repo/logger";
import { EventBus } from "@repo/events";
import { UserCreatedConsumer } from "./events/consumers/user-created-consumer";

const app = express();

app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", service: "notifications" });
});

const start = async () => {
    try {
        await EventBus.getInstance().connect(process.env.RABBITMQ_URL || "amqp://localhost");

        // Listen for UserCreated events
        new UserCreatedConsumer(EventBus.getInstance().getChannel()).listen((data, msg) => {
            logger.info(`📧 Sending welcome email to ${data.email} (User ID: ${data.id})`);
            // Simulate email sending
            setTimeout(() => {
                logger.info(`✅ Email sent to ${data.email}`);
            }, 1000);
        });

        const PORT = process.env.PORT || 3004;
        app.listen(PORT, () => {
            logger.info(`Notifications service running on port ${PORT}`);
        });
    } catch (error) {
        logger.error(error, "Failed to start Notifications Service");
    }
};

start();
