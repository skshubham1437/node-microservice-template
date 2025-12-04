import { Consumer, Queue, UserCreatedEvent } from "@repo/events";
import { logger } from "@repo/logger";
import { Message } from "amqplib";

export class UserCreatedConsumer extends Consumer<UserCreatedEvent> {
    subject: Queue.UserCreated = Queue.UserCreated;

    async listen(callback: (data: UserCreatedEvent["data"], msg: Message) => void): Promise<void> {
        await super.listen(callback);
    }
}
