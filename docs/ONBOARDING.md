# Microservices Onboarding Guide

**Welcome to the Node.js Microservices Template!** This comprehensive guide will help you understand, build, and deploy microservices—even if you're new to this architecture.

## Table of Contents

1. [Introduction to Microservices](#1-introduction-to-microservices)
2. [Project Overview](#2-project-overview)
3. [Getting Started](#3-getting-started)
4. [Understanding the Architecture](#4-understanding-the-architecture)
5. [Service Creation Workflow](#5-service-creation-workflow)
6. [Inter-Service Communication](#6-inter-service-communication)
7. [Service Discovery & Configuration](#7-service-discovery--configuration)
8. [Data Management](#8-data-management)
9. [Security & Authentication](#9-security--authentication)
10. [Observability & Monitoring](#10-observability--monitoring)
11. [Deployment & Scaling](#11-deployment--scaling)
12. [Common Pitfalls & Best Practices](#12-common-pitfalls--best-practices)
13. [Learning Path](#13-learning-path)

---

## 1. Introduction to Microservices

### What are Microservices?

Microservices is an architectural style where an application is composed of **small, independent services** that communicate over well-defined APIs. Each service:
- Focuses on a specific business capability (e.g., authentication, user management)
- Can be developed, deployed, and scaled independently
- Owns its data and business logic
- Communicates with other services via lightweight protocols (HTTP, messaging)

### Monolith vs Microservices

```
┌─────────────────────────────────────────────────────────────────┐
│                        MONOLITH                                 │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  Single Application                                    │    │
│  │  - All features in one codebase                        │    │
│  │  - Shared database                                     │    │
│  │  - Deployed as single unit                             │    │
│  │  - Tight coupling                                      │    │
│  └────────────────────────────────────────────────────────┘    │
│                           ↓                                     │
│                   Single Database                               │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                     MICROSERVICES                               │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐                 │
│  │   Auth   │    │  Users   │    │ Payments │                 │
│  │ Service  │    │ Service  │    │ Service  │                 │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘                 │
│       │               │               │                         │
│  ┌────▼─────┐    ┌───▼──────┐    ┌───▼──────┐                 │
│  │  Auth DB │    │ Users DB │    │Payments  │                 │
│  └──────────┘    └──────────┘    │   DB     │                 │
│                                   └──────────┘                 │
└─────────────────────────────────────────────────────────────────┘
```

### Benefits

✅ **Independent Deployment**: Deploy services without affecting others  
✅ **Technology Flexibility**: Use different languages/frameworks per service  
✅ **Fault Isolation**: One service failure doesn't crash the entire system  
✅ **Scalability**: Scale individual services based on demand  
✅ **Team Autonomy**: Teams can work independently on different services

### Trade-offs

⚠️ **Complexity**: Distributed systems are harder to debug  
⚠️ **Network Latency**: Service-to-service calls add overhead  
⚠️ **Data Consistency**: Maintaining consistency across services is challenging  
⚠️ **Testing**: End-to-end testing requires multiple services running  
⚠️ **Deployment**: Requires orchestration (Docker, Kubernetes)

---

## 2. Project Overview

### System Architecture

```mermaid
graph TB
    Client[Client<br/>Web/Mobile App] --> Gateway[API Gateway<br/>Port 3000]
    
    subgraph Services
        Gateway --> Auth[Auth Service<br/>Port 3001]
        Gateway --> Users[Users Service<br/>Port 3002]
        Gateway --> Notifications[Notifications Service<br/>Port 3004]
    end
    
    subgraph Infrastructure
        Auth --> DB[(PostgreSQL<br/>Port 5432)]
        Users --> DB
        Users --> Redis[(Redis Cache<br/>Port 6379)]
        Gateway --> Redis
        
        Auth -.->|Publish Events| RabbitMQ[RabbitMQ<br/>Port 5672]
        RabbitMQ -.->|Consume Events| Notifications
    end
    
    subgraph Observability
        Services --> Prometheus[Prometheus<br/>Metrics]
        Services --> Loki[Loki<br/>Logs]
        Services --> Jaeger[Jaeger<br/>Traces]
        Prometheus --> Grafana[Grafana<br/>Dashboards]
        Loki --> Grafana
        Jaeger --> Grafana
    end
```

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Runtime** | Node.js 18+ | JavaScript runtime |
| **Language** | TypeScript 5.x | Type-safe development |
| **Framework** | Express.js | Web server framework |
| **Database** | PostgreSQL 17 | Relational database |
| **ORM** | Prisma 6.x | Database client & migrations |
| **Cache** | Redis | In-memory caching |
| **Message Broker** | RabbitMQ 3.x | Async communication |
| **Monorepo** | Turborepo + pnpm | Workspace management |
| **Authentication** | JWT | Token-based auth |
| **Validation** | Zod | Schema validation |
| **Logging** | Pino → Loki | Structured logging |
| **Metrics** | Prometheus | Metrics collection |
| **Tracing** | OpenTelemetry → Jaeger | Distributed tracing |
| **Dashboards** | Grafana | Unified observability |

### Repository Structure

```
node-microservices-template/
├── apps/                          # Microservices
│   ├── gateway/                   # API Gateway (Reverse Proxy)
│   ├── auth/                      # Authentication & Authorization
│   ├── users/                     # User Management
│   └── notifications/             # Async Email/SMS Service
├── packages/                      # Shared Libraries
│   ├── common/                    # Middleware, errors, utils
│   ├── database/                  # Prisma client & schema
│   ├── logger/                    # Pino logger configuration
│   ├── events/                    # RabbitMQ event bus
│   ├── tsconfig/                  # Shared TypeScript configs
│   └── eslint-config/             # Linting rules
├── docs/                          # Documentation
├── diagrams/                      # Architecture diagrams
├── monitoring/                    # Prometheus/Grafana configs
├── docker-compose.yml             # Local infrastructure
├── turbo.json                     # Turborepo configuration
└── pnpm-workspace.yaml            # Workspace definition
```

### Current Services

| Service | Port | Responsibility |
|---------|------|----------------|
| **Gateway** | 3000 | Route requests, rate limiting, API docs |
| **Auth** | 3001 | Signup, signin, JWT generation |
| **Users** | 3002 | User CRUD, profile management |
| **Notifications** | 3004 | Send emails/SMS (async consumer) |

---

## 3. Getting Started

### Prerequisites

**Required:**
- Node.js ≥ 18.0.0
- pnpm ≥ 9.0.0
- Docker & Docker Compose
- Git

**Recommended:**
- VS Code with ESLint, Prettier, Prisma extensions
- Postman or Insomnia (API testing)
- Database client (TablePlus, DBeaver, pgAdmin)

### Quick Start

```bash
# 1. Install pnpm globally
npm install -g pnpm

# 2. Clone and install dependencies
git clone <repository-url>
cd node-microservices-template
pnpm install

# 3. Copy environment files
cp packages/database/.env.example packages/database/.env
cp apps/auth/.env.example apps/auth/.env
cp apps/users/.env.example apps/users/.env
cp apps/gateway/.env.example apps/gateway/.env

# 4. Start infrastructure (Postgres, Redis, RabbitMQ, Monitoring)
docker-compose up -d

# 5. Setup database
pnpm run db:generate
pnpm run db:migrate

# 6. Start all services
pnpm dev
```

### Verify Installation

```bash
# Check health endpoints
curl http://localhost:3000/health  # Gateway
curl http://localhost:3001/health  # Auth
curl http://localhost:3002/health  # Users

# Visit Swagger documentation
open http://localhost:3000/api-docs

# Access monitoring dashboards
open http://localhost:3003  # Grafana (admin/admin)
open http://localhost:9090  # Prometheus
open http://localhost:16686 # Jaeger
```

**Expected Output:**
All health checks should return `{"status":"ok","service":"<name>"}`.

---

## 4. Understanding the Architecture

### Request Lifecycle

Let's trace a complete request through the system:

```mermaid
sequenceDiagram
    participant C as Client
    participant G as Gateway
    participant A as Auth Service
    participant D as Database
    participant R as RabbitMQ
    participant N as Notifications

    Note over C,N: User Signup Flow
    
    C->>G: POST /v1/auth/signup
    G->>G: Rate Limit Check (100/15min)
    G->>G: Generate Request ID
    G->>A: Proxy to /v1/signup
    
    A->>A: Validate with Zod
    A->>D: Check if email exists
    
    alt Email exists
        D-->>A: User found
        A-->>G: 400 Bad Request
        G-->>C: Error: Email already exists
    else Email unique
        D-->>A: No user found
        A->>D: Create user (hashed password)
        D-->>A: User created
        A->>A: Generate JWT token
        A->>R: Publish UserCreated event
        A-->>G: 201 + {user, token}
        G-->>C: Success response
        
        Note over R,N: Async Processing
        R->>N: Deliver UserCreated event
        N->>N: Send welcome email
        N->>R: Acknowledge message
    end
```

### Service Responsibilities

**API Gateway** (`gateway/`)
- Entry point for all client requests
- Rate limiting (DDoS protection)
- Request ID tracking
- Proxies to services based on path
- Serves Swagger documentation
- No business logic

**Auth Service** (`auth/`)
- User signup & signin
- Password hashing (bcrypt)
- JWT token generation & validation
- Publishes `UserCreated` events
- Database: Write operations only

**Users Service** (`users/`)
- User profile management
- CRUD operations on users
- Protected by JWT middleware
- Uses Redis for caching
- Database: Read & Update operations

**Notifications Service** (`notifications/`)
- Listens for events (UserCreated, etc.)
- Sends emails/SMS asynchronously
- No HTTP endpoints (consumer only)
- Fault-tolerant with message acknowledgment

### Shared Packages

**`@repo/common`**
- Middleware: `requireAuth`, `validateRequest`, `errorHandler`, `requestId`
- Errors: `BadRequestError`, `UnauthorizedError`, `NotFoundError`
- Utils: `validateEnv`, `formatDate`

**`@repo/database`**
- Singleton Prisma client
- Schema definitions (`prisma/schema.prisma`)
- Migration management

**`@repo/logger`**
- Pino logger instance
- Configured to send logs to Loki
- Structured JSON logging

**`@repo/events`**
- EventBus singleton (RabbitMQ connection)
- Publisher & Consumer base classes
- Event type definitions

---

## 5. Service Creation Workflow

Let's create a new `Orders` service step-by-step.

### Step 1: Create Directory Structure

```bash
mkdir -p apps/orders/src/{controllers,services,routes,schemas}
cd apps/orders
```

### Step 2: Initialize Package

Create `package.json`:

```json
{
  "name": "orders-service",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@repo/common": "workspace:*",
    "@repo/database": "workspace:*",
    "@repo/logger": "workspace:*",
    "@repo/events": "workspace:*",
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "morgan": "^1.10.0",
    "dotenv": "^16.0.3",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@repo/typescript-config": "workspace:*",
    "@types/express": "^4.17.17",
    "@types/cors": "^2.8.13",
    "@types/morgan": "^1.9.4",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

### Step 3: TypeScript Configuration

Create `tsconfig.json`:

```json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
```

### Step 4: Environment Variables

Create `.env` file:

```env
PORT=3005
DATABASE_URL="postgresql://postgres:password@localhost:5432/microservices_db"
RABBITMQ_URL="amqp://localhost:5672"
SERVICE_NAME="orders-service"
```

### Step 5: Define Schema

Create `src/schemas/order.schema.ts`:

```typescript
import { z } from "zod";

export const createOrderSchema = z.object({
  body: z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    totalAmount: z.number().positive(),
  }),
});

export const getOrderSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});
```

### Step 6: Create Service Layer

Create `src/services/order.service.ts`:

```typescript
import { prisma } from "@repo/database";
import { NotFoundError } from "@repo/common";

export class OrderService {
  static async createOrder(
    userId: string,
    productId: string,
    quantity: number,
    totalAmount: number
  ) {
    const order = await prisma.order.create({
      data: {
        userId,
        productId,
        quantity,
        totalAmount,
        status: "PENDING",
      },
    });
    return order;
  }

  static async getOrderById(orderId: string, userId: string) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
    });

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    return order;
  }

  static async listOrders(userId: string) {
    return await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }
}
```

### Step 7: Create Controller

Create `src/controllers/order.controller.ts`:

```typescript
import { Request, Response, NextFunction } from "express";
import { OrderService } from "../services/order.service";

export class OrderController {
  static async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { productId, quantity, totalAmount } = req.body;
      const userId = req.currentUser!.userId;

      const order = await OrderService.createOrder(
        userId,
        productId,
        quantity,
        totalAmount
      );

      res.status(201).json({ order });
    } catch (error) {
      next(error);
    }
  }

  static async getOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.currentUser!.userId;

      const order = await OrderService.getOrderById(id, userId);
      res.json({ order });
    } catch (error) {
      next(error);
    }
  }

  static async listOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.currentUser!.userId;
      const orders = await OrderService.listOrders(userId);
      res.json({ orders });
    } catch (error) {
      next(error);
    }
  }
}
```

### Step 8: Define Routes

Create `src/routes/orders.ts`:

```typescript
import express from "express";
import { validateRequest, requireAuth } from "@repo/common";
import { OrderController } from "../controllers/order.controller";
import { createOrderSchema, getOrderSchema } from "../schemas/order.schema";

const router = express.Router();

router.post(
  "/",
  requireAuth,
  validateRequest(createOrderSchema),
  OrderController.createOrder
);

router.get(
  "/:id",
  requireAuth,
  validateRequest(getOrderSchema),
  OrderController.getOrder
);

router.get(
  "/",
  requireAuth,
  OrderController.listOrders
);

export { router as ordersRouter };
```

### Step 9: Create Entry Point

Create `src/index.ts`:

```typescript
import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import { z } from "zod";
import { logger } from "@repo/logger";
import { errorHandler, metricsMiddleware, metricsEndpoint, validateEnv } from "@repo/common";
import { prisma } from "@repo/database";
import { EventBus } from "@repo/events";
import { ordersRouter } from "./routes/orders";

const app = express();

// Validate environment
validateEnv(
  z.object({
    DATABASE_URL: z.string(),
    PORT: z.string().optional(),
    RABBITMQ_URL: z.string(),
  })
);

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
app.use(metricsMiddleware);

// Health checks
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "orders" });
});

app.get("/readiness", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ready", service: "orders" });
  } catch (error) {
    res.status(503).json({ status: "not ready", service: "orders" });
  }
});

app.get("/metrics", metricsEndpoint);

// Routes
app.use("/v1", ordersRouter);
app.use(errorHandler);

const PORT = process.env.PORT || 3005;

const start = async () => {
  try {
    await EventBus.getInstance().connect(process.env.RABBITMQ_URL!);
    
    const server = app.listen(PORT, () => {
      logger.info(`Orders service running on port ${PORT}`);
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
    logger.error(error, "Failed to start Orders Service");
    process.exit(1);
  }
};

start();
```

### Step 10: Add to Gateway

Update `apps/gateway/src/index.ts`:

```typescript
// Add proxy configuration
app.use(
  "/v1/orders",
  createProxyMiddleware({
    target: process.env.ORDERS_SERVICE_URL || "http://localhost:3005",
    changeOrigin: true,
    pathRewrite: { "^/v1/orders": "/v1" },
    onProxyReq: (proxyReq, req) => {
      const requestId = req.headers["x-request-id"];
      if (requestId) {
        proxyReq.setHeader("x-request-id", requestId);
      }
    },
  })
);
```

Add environment variable to `apps/gateway/.env`:

```env
ORDERS_SERVICE_URL="http://localhost:3005"
```

### Step 11: Update Prisma Schema

Add Order model to `packages/database/prisma/schema.prisma`:

```prisma
model Order {
  id          String   @id @default(uuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  productId   String
  quantity    Int
  totalAmount Float
  status      String   @default("PENDING")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([userId])
}
```

Update User model to add relation:

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String
  name      String?
  role      String   @default("USER")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  orders    Order[]  // Add this line
}
```

### Step 12: Create Migration

```bash
pnpm run db:migrate
# Name it: "add_order_model"
```

### Step 13: Create Dockerfile

Create `apps/orders/Dockerfile`:

```dockerfile
FROM node:18-alpine AS base

# Install pnpm
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

FROM base AS builder
WORKDIR /app
RUN pnpm install -g turbo
COPY . .
RUN turbo prune --scope=orders-service --docker

FROM base AS installer
WORKDIR /app
COPY --from=builder /app/out/json/ .
RUN pnpm install

COPY --from=builder /app/out/full/ .
RUN pnpm run build --filter=orders-service

FROM base AS runner
WORKDIR /app
COPY --from=installer /app .
WORKDIR /app/apps/orders
CMD ["pnpm", "start"]
```

### Step 14: Add to Docker Compose

Update `docker-compose.yml`:

```yaml
  orders:
    build:
      context: .
      dockerfile: apps/orders/Dockerfile
    ports:
      - "3005:3005"
    environment:
      - PORT=3005
      - DATABASE_URL=postgresql://postgres:password@postgres:5432/microservices_db
      - RABBITMQ_URL=amqp://rabbitmq:5672
      - SERVICE_NAME=orders-service
    depends_on:
      - postgres
      - rabbitmq
    networks:
      - microservices-network
```

### Step 15: Test Your Service

```bash
# Start the service
pnpm dev

# Test health check
curl http://localhost:3005/health

# Create an order (get JWT from auth service first)
curl -X POST http://localhost:3000/v1/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "550e8400-e29b-41d4-a716-446655440000",
    "quantity": 2,
    "totalAmount": 99.99
  }'

# Get orders
curl http://localhost:3000/v1/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Common Issues

❌ **Port already in use**: Change PORT in `.env`  
❌ **Database connection failed**: Ensure Postgres is running (`docker-compose ps`)  
❌ **Prisma client not found**: Run `pnpm run db:generate`  
❌ **RabbitMQ connection failed**: Check RabbitMQ is running on port 5672

---

## 6. Inter-Service Communication

### Synchronous Communication (HTTP)

**Use When:**
- You need an immediate response
- The operation is critical to the user's request
- Example: Get user profile, validate credentials

**How it Works:**

```
Client → Gateway → Service → Database → Service → Gateway → Client
```

**Example: Service-to-Service Call**

```typescript
// users-service calling auth-service
import axios from "axios";

async function validateToken(token: string) {
  const response = await axios.post(
    `${process.env.AUTH_SERVICE_URL}/v1/validate`,
    { token }
  );
  return response.data.valid;
}
```

**Best Practices:**
- ✅ Route through API Gateway when possible
- ✅ Implement circuit breakers for fault tolerance
- ✅ Set timeouts on HTTP calls
- ✅ Use connection pooling
- ❌ Avoid deep service chains (A → B → C → D)

### Asynchronous Communication (Events)

**Use When:**
- The operation can happen later
- You want to decouple services
- Multiple services need to react to an event
- Example: Send welcome email, update analytics

**Architecture:**

```
Publisher → RabbitMQ Exchange → Queue → Consumer
```

**Event Flow Diagram:**

```mermaid
sequenceDiagram
    participant Auth as Auth Service
    participant RMQ as RabbitMQ
    participant Notif as Notifications Service
    participant Email as Email Provider

    Auth->>Auth: User signup successful
    Auth->>RMQ: Publish UserCreated event
    Note over RMQ: Event queued in<br/>"user:created" queue
    RMQ->>Notif: Deliver event
    Notif->>Email: Send welcome email
    Email-->>Notif: Email sent
    Notif->>RMQ: Acknowledge (ack)
    Note over RMQ: Message removed from queue
```

**Step-by-Step Implementation:**

#### 1. Define Event Type

In `packages/events/src/index.ts`:

```typescript
export enum Queue {
  UserCreated = "user:created",
  OrderPlaced = "order:placed", // Add new event
}

export interface OrderPlacedEvent {
  subject: Queue.OrderPlaced;
  data: {
    orderId: string;
    userId: string;
    totalAmount: number;
  };
}
```

#### 2. Create Publisher

In `apps/orders/src/events/order-placed-publisher.ts`:

```typescript
import { Publisher, OrderPlacedEvent, Queue } from "@repo/events";
import { Channel } from "amqplib";

export class OrderPlacedPublisher extends Publisher<OrderPlacedEvent> {
  subject = Queue.OrderPlaced;

  constructor(client: Channel) {
    super(client);
  }
}
```

#### 3. Publish Event

In `apps/orders/src/services/order.service.ts`:

```typescript
import { EventBus } from "@repo/events";
import { OrderPlacedPublisher } from "../events/order-placed-publisher";

static async createOrder(...) {
  const order = await prisma.order.create({ ... });
  
  // Publish event
  const channel = EventBus.getInstance().getChannel();
  await new OrderPlacedPublisher(channel).publish({
    orderId: order.id,
    userId: order.userId,
    totalAmount: order.totalAmount,
  });
  
  return order;
}
```

#### 4. Create Consumer

In `apps/notifications/src/events/order-placed-consumer.ts`:

```typescript
import { Consumer, OrderPlacedEvent, Queue } from "@repo/events";
import { Channel, Message } from "amqplib";
import { logger } from "@repo/logger";

export class OrderPlacedConsumer extends Consumer<OrderPlacedEvent> {
  subject = Queue.OrderPlaced;

  constructor(client: Channel) {
    super(client);
  }

  async onMessage(data: OrderPlacedEvent["data"], msg: Message) {
    logger.info(`Processing order placed: ${data.orderId}`);
    
    // Send order confirmation email
    await sendEmail({
      to: getUserEmail(data.userId),
      subject: "Order Confirmation",
      body: `Your order #${data.orderId} for $${data.totalAmount} has been placed.`,
    });
    
    logger.info(`Order confirmation sent for ${data.orderId}`);
  }
}
```

#### 5. Start Consumer

In `apps/notifications/src/index.ts`:

```typescript
import { EventBus } from "@repo/events";
import { OrderPlacedConsumer } from "./events/order-placed-consumer";

const start = async () => {
  await EventBus.getInstance().connect(process.env.RABBITMQ_URL!);
  const channel = EventBus.getInstance().getChannel();
  
  // Start all consumers
  await new UserCreatedConsumer(channel).listen();
  await new OrderPlacedConsumer(channel).listen();
  
  logger.info("Event consumers started");
};
```

### Message Reliability

**Acknowledgment:**
```typescript
// Manual acknowledgment
this.client.consume(this.subject, (msg) => {
  if (msg) {
    try {
      const content = JSON.parse(msg.content.toString());
      callback(content, msg);
      this.client.ack(msg); // Success: remove from queue
    } catch (error) {
      this.client.nack(msg, false, true); // Error: requeue
    }
  }
});
```

**Idempotency:**

Always design consumers to be idempotent (safe to process same message multiple times):

```typescript
async onMessage(data: OrderPlacedEvent["data"]) {
  // Check if email already sent
  const alreadySent = await prisma.emailLog.findUnique({
    where: { orderId: data.orderId },
  });
  
  if (alreadySent) {
    logger.info(`Email already sent for order ${data.orderId}`);
    return;
  }
  
  await sendEmail(...);
  
  // Record that email was sent
  await prisma.emailLog.create({
    data: { orderId: data.orderId, sentAt: new Date() },
  });
}
```

---

## 7. Service Discovery & Configuration

### Environment-Based Configuration

Each service uses environment variables for configuration:

```env
# Service Configuration
PORT=3005
SERVICE_NAME=orders-service

# Dependencies
DATABASE_URL=postgresql://postgres:password@localhost:5432/microservices_db
REDIS_URL=redis://localhost:6379
RABBITMQ_URL=amqp://localhost:5672

# Auth
JWT_KEY=super-secret-key-change-in-production

# External Services
SENDGRID_API_KEY=your-key-here
```

**Validation on Startup:**

```typescript
import { validateEnv } from "@repo/common";
import { z } from "zod";

validateEnv(
  z.object({
    DATABASE_URL: z.string().url(),
    PORT: z.string().regex(/^\d+$/),
    JWT_KEY: z.string().min(32),
  })
);
```

If any variable is missing or invalid, the service **fails fast** on startup.

### Service Registration

Services register with the API Gateway via static configuration:

```typescript
// apps/gateway/src/index.ts
const serviceRoutes = {
  "/v1/auth": process.env.AUTH_SERVICE_URL || "http://localhost:3001",
  "/v1/users": process.env.USERS_SERVICE_URL || "http://localhost:3002",
  "/v1/orders": process.env.ORDERS_SERVICE_URL || "http://localhost:3005",
};

Object.entries(serviceRoutes).forEach(([path, target]) => {
  app.use(
    path,
    createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: { [`^${path}`]: "/v1" },
    })
  );
});
```

### Health Checks

Every service implements health endpoints:

```typescript
// Basic health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "orders" });
});

// Readiness check (includes dependencies)
app.get("/readiness", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`; // Check DB
    // Could also check Redis, RabbitMQ, etc.
    res.status(200).json({ status: "ready", service: "orders" });
  } catch (error) {
    res.status(503).json({ status: "not ready", service: "orders" });
  }
});
```

**Kubernetes Probes:**

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 3005
  initialDelaySeconds: 10
  periodSeconds: 30

readinessProbe:
  httpGet:
    path: /readiness
    port: 3005
  initialDelaySeconds: 5
  periodSeconds: 10
```

### Future: Dynamic Service Discovery

For production with many services, consider:
- **Consul**: Service mesh with health checking
- **Eureka**: Netflix's service registry
- **Kubernetes DNS**: Built-in service discovery

---

## 8. Data Management

### Database Strategy

**Current Approach: Shared Database**

All services connect to the same PostgreSQL instance but own their tables:

```
PostgreSQL (microservices_db)
├── users (owned by auth & users services)
├── orders (owned by orders service)
└── notifications_log (owned by notifications service)
```

**Pros:**
- ✅ Simple to set up
- ✅ Easy transactions
- ✅ ACID guarantees

**Cons:**
- ❌ Tight coupling on schema
- ❌ Hard to scale independently
- ❌ Single point of failure

### Future: Database Per Service

For true independence:

```
Auth Service → Postgres (auth_db)
Orders Service → Postgres (orders_db)
Users Service → Postgres (users_db)
```

### Data Consistency Patterns

#### 1. Eventual Consistency

Accept that data will be consistent *eventually*, not immediately:

```typescript
// Order Service: Create order
const order = await prisma.order.create({ ... });
await eventBus.publish({ type: "OrderPlaced", orderId: order.id });

// Inventory Service: Listen for OrderPlaced
consumer.listen(async (event) => {
  await prisma.inventory.update({
    where: { productId: event.productId },
    data: { quantity: { decrement: event.quantity } },
  });
});
```

**Timeline:**
```
T0: Order created (status: PENDING)
T1: Event published
T2: Inventory updated
T3: Order status updated (status: CONFIRMED)
```

#### 2. Saga Pattern

For distributed transactions:

```mermaid
sequenceDiagram
    participant O as Orders Service
    participant P as Payment Service
    participant I as Inventory Service

    O->>O: Create order (PENDING)
    O->>P: Publish PaymentRequested
    P->>P: Process payment
    alt Payment Success
        P->>I: Publish PaymentSucceeded
        I->>I: Reserve inventory
        I->>O: Publish InventoryReserved
        O->>O: Update order (CONFIRMED)
    else Payment Failed
        P->>O: Publish PaymentFailed
        O->>O: Update order (CANCELLED)
    end
```

### Database Migrations

**Always use migrations in production:**

```bash
# Create a new migration
pnpm run db:migrate
# Name: add_order_status_column

# Apply migrations in production
pnpm run db:migrate:deploy
```

**Never use** `pnpm run db:push` in production (it can lose data).

---

## 9. Security & Authentication

### JWT Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant G as Gateway
    participant A as Auth Service
    participant U as Users Service

    Note over C,A: Login
    C->>G: POST /v1/auth/signin
    G->>A: Proxy request
    A->>A: Verify credentials
    A->>A: Generate JWT
    A-->>G: 200 + {token}
    G-->>C: Return token

    Note over C,U: Access Protected Resource
    C->>G: GET /v1/users/me<br/>Header: Authorization: Bearer JWT
    G->>U: Proxy with JWT
    U->>U: Verify JWT signature
    U->>U: Extract userId from token
    U-->>G: 200 + {user}
    G-->>C: Return user
```

### JWT Token Structure

```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "role": "USER",
  "iat": 1701628800,
  "exp": 1701715200
}
```

### Role-Based Access Control (RBAC)

**Middleware:**

```typescript
// packages/common/src/middlewares/require-role.ts
export const requireRole = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      throw new UnauthorizedError("Not authenticated");
    }

    if (!allowedRoles.includes(req.currentUser.role)) {
      throw new ForbiddenError("Insufficient permissions");
    }

    next();
  };
};
```

**Usage:**

```typescript
router.delete(
  "/users/:id",
  requireAuth,
  requireRole([Role.ADMIN]),
  UserController.delete
);
```

### Security Checklist

Before deploying to production:

- [ ] Strong JWT_KEY (≥64 characters, random)
- [ ] Database connections use SSL (`?sslmode=require`)
- [ ] Rate limiting enabled on Gateway
- [ ] CORS configured with allowed origins only
- [ ] Helmet middleware for security headers
- [ ] Input validation on all endpoints (Zod)
- [ ] Passwords hashed with bcrypt (10+ rounds)
- [ ] Secrets in environment variables, not code
- [ ] Error messages don't leak sensitive info
- [ ] Logging doesn't include passwords/tokens
- [ ] HTTPS enabled (TLS certificates)

**Detailed Guide:** See [SECURITY.md](./SECURITY.md)

---

## 10. Observability & Monitoring

### The Three Pillars

**Metrics** → Prometheus → Grafana  
**Logs** → Pino → Loki → Grafana  
**Traces** → OpenTelemetry → Jaeger → Grafana

### Metrics (Prometheus)

Every service exposes `/metrics` endpoint:

```typescript
import { metricsMiddleware, metricsEndpoint } from "@repo/common";

app.use(metricsMiddleware);
app.get("/metrics", metricsEndpoint);
```

**Available Metrics:**
- `http_request_duration_seconds` - Response time histogram
- `http_requests_total` - Total request counter
- `process_cpu_user_seconds_total` - CPU usage
- `process_resident_memory_bytes` - Memory usage

**Query Example:**

```promql
# Average response time per service
avg(rate(http_request_duration_seconds_sum[5m])) by (service)

# Error rate
sum(rate(http_requests_total{status=~"5.."}[5m])) by (service)
```

### Logs (Loki)

Structured JSON logs sent to Loki:

```typescript
import { logger } from "@repo/logger";

logger.info("User created", { userId: user.id, email: user.email });
logger.warn("Rate limit approaching", { ip: req.ip, count: 95 });
logger.error(error, "Database connection failed");
```

**Query Example (LogQL):**

```logql
# All errors from auth service
{service="auth-service"} |= "error"

# Failed login attempts
{service="auth-service"} | json | msg =~ "Invalid (password|credentials)"
```

### Traces (Jaeger)

OpenTelemetry auto-instruments HTTP requests and database queries:

```typescript
// packages/common/src/tracing.ts
import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({
    url: "http://localhost:4318/v1/traces",
  }),
  // Auto-instrumentation for Express, Prisma, HTTP
});

sdk.start();
```

**View Traces:**
1. Make a request to any endpoint
2. Copy the `X-Request-ID` header
3. Open Jaeger: http://localhost:16686
4. Search by service or request ID
5. See complete waterfall: Gateway → Service → Database

### Grafana Dashboards

Access: http://localhost:3003 (admin/admin)

**Pre-configured Dashboard: "Microservices Monitor"**

Panels:
- Request Rate (req/sec)
- Error Rate (%)
- Latency (p95, p99)
- CPU/Memory usage
- Live logs stream
- Recent traces

**Detailed Guide:** See [OBSERVABILITY.md](./OBSERVABILITY.md)

---

## 11. Deployment & Scaling

### Local Development

```bash
# Start infrastructure
docker-compose up -d

# Start services
pnpm dev
```

Services run on `localhost` with hot reload (tsx watch).

### Docker Deployment

Build images:

```bash
# Build all services
docker-compose build

# Or build individual service
docker build -f apps/orders/Dockerfile -t orders-service .
```

Run with Docker Compose:

```bash
docker-compose up -d
```

### Production Deployment (Kubernetes)

**Example Deployment Manifest:**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: orders-service
  template:
    metadata:
      labels:
        app: orders-service
    spec:
      containers:
      - name: orders
        image: ghcr.io/yourorg/orders-service:latest
        ports:
        - containerPort: 3005
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: DATABASE_URL
        - name: JWT_KEY
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: JWT_KEY
        livenessProbe:
          httpGet:
            path: /health
            port: 3005
        readinessProbe:
          httpGet:
            path: /readiness
            port: 3005
---
apiVersion: v1
kind: Service
metadata:
  name: orders-service
spec:
  selector:
    app: orders-service
  ports:
  - port: 80
    targetPort: 3005
```

### Horizontal Scaling

**Stateless Services:**
All services are stateless (no in-memory sessions), so they can be scaled horizontally:

```bash
# Kubernetes
kubectl scale deployment orders-service --replicas=5

# Docker Compose
docker-compose up -d --scale orders=3
```

**Database Scaling:**
- Read replicas for read-heavy workloads
- Connection pooling (Prisma handles this)
- Consider managed databases (AWS RDS, Google Cloud SQL)

**Caching Layer:**
Use Redis to reduce database load:

```typescript
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL });

async function getUserProfile(userId: string) {
  // Try cache first
  const cached = await redis.get(`user:${userId}`);
  if (cached) return JSON.parse(cached);

  // Cache miss: fetch from database
  const user = await prisma.user.findUnique({ where: { id: userId } });
  
  // Store in cache (TTL: 5 minutes)
  await redis.setEx(`user:${userId}`, 300, JSON.stringify(user));
  
  return user;
}
```

### CI/CD Pipeline

**GitHub Actions** (`.github/workflows/cd.yml`):

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker images
        run: |
          docker build -f apps/gateway/Dockerfile -t ghcr.io/${{ github.repository }}/gateway:latest .
          docker build -f apps/auth/Dockerfile -t ghcr.io/${{ github.repository }}/auth:latest .
          docker build -f apps/users/Dockerfile -t ghcr.io/${{ github.repository }}/users:latest .
      
      - name: Push to GHCR
        run: |
          echo ${{ secrets.GITHUB_TOKEN }} | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push ghcr.io/${{ github.repository }}/gateway:latest
          docker push ghcr.io/${{ github.repository }}/auth:latest
          docker push ghcr.io/${{ github.repository }}/users:latest
```

---

## 12. Common Pitfalls & Best Practices

### ❌ Pitfall 1: Too Many Small Services

**Problem:** Creating a service for every small feature leads to complexity.

**Solution:** Start with larger services and split only when needed:
- High traffic on specific feature
- Different scaling requirements
- Team boundaries

### ❌ Pitfall 2: Distributed Monolith

**Problem:** Services are "micro" in deployment but tightly coupled in code.

**Symptoms:**
- Services call each other synchronously in chains (A → B → C)
- Shared database with foreign key constraints across services
- Deploying one service breaks others

**Solution:**
- Use async communication where possible
- Services own their data
- Define clear API contracts

### ❌ Pitfall 3: No Error Handling

**Problem:** Service crashes on unexpected errors.

**Solution:**

```typescript
// ❌ Bad
router.get("/users/:id", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  res.json({ user }); // What if user is null? What if DB fails?
});

// ✅ Good
router.get("/users/:id", async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new NotFoundError("User not found");
    res.json({ user });
  } catch (error) {
    next(error); // errorHandler middleware handles this
  }
});
```

### ❌ Pitfall 4: Ignoring Idempotency

**Problem:** Processing the same event multiple times causes issues.

**Example:** Sending the same welcome email 10 times.

**Solution:**

```typescript
async onMessage(data: UserCreatedEvent["data"]) {
  // Check if already processed
  const existing = await prisma.emailLog.findUnique({
    where: { userId: data.id },
  });
  
  if (existing) {
    logger.info(`Welcome email already sent to ${data.id}`);
    return;
  }
  
  await sendEmail(data.email, "Welcome!");
  await prisma.emailLog.create({ data: { userId: data.id } });
}
```

### ❌ Pitfall 5: No Health Checks

**Problem:** Kubernetes routes traffic to unhealthy pods.

**Solution:** Always implement `/health` and `/readiness` endpoints.

### ✅ Best Practice 1: API Versioning

**All routes use `/v1/` prefix:**

```typescript
app.use("/v1", ordersRouter);
```

When breaking changes are needed, create `/v2/`:

```typescript
app.use("/v1", ordersRouterV1);
app.use("/v2", ordersRouterV2);
```

### ✅ Best Practice 2: Request ID Tracking

**Every request gets a unique ID:**

```typescript
app.use(requestId); // Middleware adds X-Request-ID header

logger.info("Order created", { 
  orderId: order.id,
  reqId: req.headers["x-request-id"] 
});
```

**Use Case:** Find all logs related to a single user request across multiple services.

### ✅ Best Practice 3: Graceful Shutdown

**Always handle SIGTERM:**

```typescript
const shutdown = async () => {
  logger.info("Shutting down gracefully");
  server.close(async () => {
    await prisma.$disconnect();
    await redis.quit();
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
```

### ✅ Best Practice 4: Configuration Validation

**Fail fast if config is wrong:**

```typescript
validateEnv(
  z.object({
    DATABASE_URL: z.string().url(),
    JWT_KEY: z.string().min(32),
  })
);
```

### ✅ Best Practice 5: Structured Logging

**Use structured logs, not console.log:**

```typescript
// ❌ Bad
console.log("User created: " + userId);

// ✅ Good
logger.info("User created", { userId, email, timestamp: new Date() });
```

**Why?** Structured logs can be queried in Loki/Grafana.

---

## 13. Learning Path

### For Absolute Beginners

**Understand the Basics**
1. Read this entire onboarding guide
2. Set up the development environment ([Section 3](#3-getting-started))
3. Run the existing services and test APIs using Swagger
4. Explore Grafana dashboards

**Make Small Changes**
1. Add a new field to the User model (e.g., `phoneNumber`)
2. Create a migration
3. Update validation schemas
4. Test the change

**Create Your First Service**
1. Follow [Section 5](#5-service-creation-workflow) to create a simple service
2. Implement 2-3 simple CRUD endpoints
3. Add health checks and metrics
4. Test thoroughly

**Add Event-Driven Logic**
1. Define a new event type
2. Publish an event from your service
3. Create a consumer in notifications service
4. Verify end-to-end flow

### Recommended Reading Order

1. ✅ [ONBOARDING.md](./ONBOARDING.md) (this document)
2. [APPLICATION_FLOW.md](./APPLICATION_FLOW.md) - Detailed request flow
3. [ARCHITECTURE.md](./ARCHITECTURE.md) - Design patterns and scalability
4. [DEVELOPMENT.md](./DEVELOPMENT.md) - Day-to-day development workflow
5. [API_REFERENCE.md](./API_REFERENCE.md) - Endpoint specifications
6. [SECURITY.md](./SECURITY.md) - Security best practices
7. [OBSERVABILITY.md](./OBSERVABILITY.md) - Monitoring and debugging
8. [DATABASE_MIGRATIONS.md](./DATABASE_MIGRATIONS.md) - Schema management

### Hands-On Exercises

**Exercise 1: Add a New Endpoint**
- Add `PATCH /v1/users/:id` to update user name
- Protect with `requireAuth` middleware
- Ensure users can only update their own profile

**Exercise 2: Implement Caching**
- Add Redis caching to `GET /v1/users/:id`
- Set TTL to 5 minutes
- Invalidate cache on user update

**Exercise 3: Create an Event-Driven Feature**
- When an order is created, publish `OrderPlaced` event
- Create a consumer that sends an order confirmation email
- Make it idempotent (don't send duplicate emails)

**Exercise 4: Add Role-Based Access**
- Create an admin-only endpoint: `DELETE /v1/users/:id`
- Use `requireRole([Role.ADMIN])` middleware
- Test with different user roles

### External Resources

**Microservices Concepts:**
- [Microservices.io Patterns](https://microservices.io/patterns/index.html)
- [Martin Fowler on Microservices](https://martinfowler.com/articles/microservices.html)

**Node.js Best Practices:**
- [goldbergyoni/nodebestpractices](https://github.com/goldbergyoni/nodebestpractices)

**TypeScript:**
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)

**Prisma:**
- [Prisma Docs](https://www.prisma.io/docs)

**RabbitMQ:**
- [RabbitMQ Tutorials](https://www.rabbitmq.com/getstarted.html)

**Observability:**
- [Prometheus Query Examples](https://prometheus.io/docs/prometheus/latest/querying/examples/)
- [Grafana Tutorials](https://grafana.com/tutorials/)

---

## Need Help?

**Found a bug?** Create a GitHub issue  
**Security concern?** Email security@yourcompany.com  
**General questions?** Check existing docs or ask in team chat

---

**Last Updated:** 2025-12-03  
**Document Version:** 1.0  
**Maintained by:** Engineering Team
