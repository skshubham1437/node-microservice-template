import { Publisher, Queue, UserCreatedEvent } from "@repo/events";

export class UserCreatedPublisher extends Publisher<UserCreatedEvent> {
    subject: Queue.UserCreated = Queue.UserCreated;
}
