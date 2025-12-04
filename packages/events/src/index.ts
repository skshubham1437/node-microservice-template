import * as amqp from "amqplib";

export class EventBus {
    private static instance: EventBus;
    private connection: any = null;
    private channel: any = null;
    private isConnected = false;

    private constructor() { }

    static getInstance(): EventBus {
        if (!EventBus.instance) {
            EventBus.instance = new EventBus();
        }
        return EventBus.instance;
    }

    async connect(url: string): Promise<void> {
        if (this.isConnected) return;

        try {
            this.connection = (await amqp.connect(url)) as any;
            this.channel = await this.connection.createChannel();
            this.isConnected = true;
            console.log("✅ Connected to RabbitMQ");
        } catch (error) {
            console.error("❌ Failed to connect to RabbitMQ:", error);
            throw error;
        }
    }

    getChannel(): amqp.Channel {
        if (!this.channel) {
            throw new Error("EventBus is not connected. Call connect() first.");
        }
        return this.channel;
    }
}

export abstract class Publisher<T extends { subject: string; data: any }> {
    abstract subject: T["subject"];
    protected client: amqp.Channel;

    constructor(client: amqp.Channel) {
        this.client = client;
    }

    async publish(data: T["data"]): Promise<void> {
        await this.client.assertQueue(this.subject, { durable: true });
        this.client.sendToQueue(this.subject, Buffer.from(JSON.stringify(data)), {
            persistent: true,
        });
        console.log(`📤 Event published to ${this.subject}`);
    }
}

export abstract class Consumer<T extends { subject: string; data: any }> {
    abstract subject: T["subject"];
    protected client: amqp.Channel;

    constructor(client: amqp.Channel) {
        this.client = client;
    }

    async listen(callback: (data: T["data"], msg: amqp.Message) => void): Promise<void> {
        await this.client.assertQueue(this.subject, { durable: true });

        this.client.consume(this.subject, (msg) => {
            if (msg) {
                const content = JSON.parse(msg.content.toString());
                console.log(`📥 Event received from ${this.subject}`);
                callback(content, msg);
                this.client.ack(msg);
            }
        });
    }
}

// Event Definitions
export enum Queue {
    UserCreated = "user:created",
}

export interface UserCreatedEvent {
    subject: Queue.UserCreated;
    data: {
        id: string;
        email: string;
        name?: string;
    };
}
