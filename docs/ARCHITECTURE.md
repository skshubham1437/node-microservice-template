# Architecture Overview

This document provides a comprehensive overview of the microservices architecture.

## Table of Contents
- [System Architecture](#system-architecture)
- [Service Communication](#service-communication)
- [Data Flow](#data-flow)
- [Technology Stack](#technology-stack)
- [Design Patterns](#design-patterns)

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENT                              │
│                    (Web/Mobile App)                         │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ HTTP/REST
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                     API GATEWAY                             │
│  - Rate Limiting (100 req/15min)                           │
│  - Request ID Tracking                                      │
│  - API Versioning (/v1/*)                                   │
│  - Swagger Documentation                                    │
└──────────────┬──────────────────────┬───────────────────────┘
               │                      │
               │ Proxy                │ Proxy
               │                      │
       ┌───────▼────────┐     ┌──────▼───────┐
       │  Auth Service  │     │ Users Service │
       │  Port 3001     │     │  Port 3002    │
       │                │     │                │
       │ - JWT Auth     │     │ - User CRUD   │
       │ - Signup       │     │ - Protected   │
       │ - Signin       │     │   with JWT    │
       └───────┬────────┘     └──────┬────────┘
               │                     │
               │                     │
               └──────────┬──────────┘
                          │
                          ▼
               ┌──────────────────────┐
               │   PostgreSQL (v17)   │
               │   - User Data        │
               │   - Migrations       │
               └──────────────────────┘
```

## Service Communication

### Synchronous Communication (HTTP)

**API Gateway → Services**
- Uses `http-proxy-middleware` for request proxying
- Path rewriting: `/v1/auth/*` → `/v1/*` at auth service
- Request ID propagation via headers

**Flow Example:**
```
1. Client → Gateway: POST /v1/auth/signup
2. Gateway → Auth: POST /v1/signup (with X-Request-ID)
3. Auth → Database: INSERT user
4. Auth → Gateway: 201 + JWT token
5. Gateway → Client: 201 + JWT token
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant G as Gateway
    participant A as Auth Service
    participant U as Users Service
    participant D as Database

    Note over C,D: Registration Flow
    C->>G: POST /v1/auth/signup
    G->>A: Proxy to /v1/signup
    A->>A: Validate with Zod
    A->>D: Check if email exists
    alt Email already exists
        A-->>G: 400 Bad Request
        G-->>C: 400 Error
    else Email is unique
        A->>D: Create user (hashed password)
        A->>A: Generate JWT token
        A-->>G: 201 + {user, token}
        G-->>C: 201 Created
    end

    Note over C,D: Login Flow
    C->>G: POST /v1/auth/signin
    G->>A: Proxy to /v1/signin
    A->>D: Find user by email
    A->>A: Compare password (bcrypt)
    A->>A: Generate JWT token
    A-->>G: 200 + {user, token}
    G-->>C: 200 OK

    Note over C,D: Protected Route Access
    C->>G: GET /v1/users/:id (+ JWT)
    G->>U: Proxy to /v1/:id
    U->>U: Verify JWT (requireAuth)
    U->>D: SELECT user by ID
    U-->>G: 200 + {user}
    G-->>C: 200 OK
    U-->>G: 200 + {user}
    G-->>C: 200 OK
```

### Asynchronous Communication (Event-Driven)

We use **RabbitMQ** for decoupled, reliable communication between services.

**Components:**
- **Publisher**: Emits events (e.g., `Auth Service` emits `UserCreated`).
- **Exchange/Queue**: RabbitMQ routes messages.
- **Consumer**: Listens for events (e.g., `Notification Service` listens for `UserCreated`).

**Flow Example (User Signup):**
```mermaid
sequenceDiagram
    participant A as Auth Service
    participant R as RabbitMQ
    participant N as Notification Service

    A->>A: Create User in DB
    A->>R: Publish "UserCreated" Event
    R->>N: Push Message to "user:created" Queue
    N->>N: Consume Message
    N->>N: Send Welcome Email
    N-->>R: Acknowledge Message (Ack)
```

## Data Flow

### Request Lifecycle

1. **Request Arrival**
   - Rate limiter checks IP
   - Request ID generated/extracted
   - CORS + Security headers applied

2. **Routing**
   - Gateway matches path (`/v1/auth/*` or `/v1/users/*`)
   - Proxies to appropriate service
   - Path rewrite applied

3. **Service Processing**
   ```
   HTTP Request
      ↓
   Middleware Stack:
   - dotenv.config (env vars)
   - cors()
   - express.json()
   - requestId()
   - Authentication (if required)
      ↓
   Route Handler
      ↓
   Controller
   - Extract request data
   - Call service layer
      ↓
   Service Layer
   - Business logic
   - Database operations (Prisma)
      ↓
   Response
   ```

4. **Response**
   - Service sends JSON response
   - Gateway forwards to client
   - Request ID in headers

## Technology Stack

### Core Framework
- **Runtime**: Node.js v18+
- **Language**: TypeScript 5.x
- **Framework**: Express.js

### Database & ORM
- **Database**: PostgreSQL 17 (Docker)
- **ORM**: Prisma 6.x
- **Migrations**: Prisma Migrate

### Monorepo Management
- **Tool**: Turborepo
- **Package Manager**: pnpm
- **Package Manager**: pnpm
- **Workspace**: pnpm workspaces

### Messaging & Async
- **Broker**: RabbitMQ (3.x Management)
- **Library**: amqplib (via `@repo/events`)

### CI/CD
- **Platform**: GitHub Actions
- **Registry**: GitHub Container Registry (GHCR)

### Shared Packages
```
@repo/common
├── errors (CustomError, BadRequestError, etc.)
├── middlewares (validateRequest, requireAuth, requestId)
└── utils (validateEnv, formatDate)

@repo/database
├── Prisma Client
└── Schema definitions

@repo/logger
└── Pino logger instance

@repo/tsconfig
└── Shared TypeScript configs

@repo/eslint-config
└── Shared ESLint rules
```

### Security & Validation
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcrypt
- **Input Validation**: Zod
- **Rate Limiting**: express-rate-limit
- **Security Headers**: Helmet

## Design Patterns

### 1. Controller-Service Pattern

**Purpose**: Separation of concerns

```typescript
// Controller: HTTP layer
class AuthController {
  async signup(req, res, next) {
    const { email, password, name } = req.body;
    const result = await AuthService.signup(email, password, name);
    res.status(201).json(result);
  }
}

// Service: Business logic
class AuthService {
  async signup(email, password, name) {
    // 1. Check if user exists
    // 2. Hash password
    // 3. Create user in DB
    // 4. Generate JWT
    return { user, token };
  }
}
```

### 2. Singleton Pattern (Prisma Client)

**Purpose**: Database connection pooling

```typescript
const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({ log: ["query"] });

if (process.env.NODE_ENV !== "production") 
  globalForPrisma.prisma = prisma;
```

### 3. Middleware Chain Pattern

**Purpose**: Request processing pipeline

```typescript
app.use(limiter);           // Rate limiting
app.use(requestId);         // Request tracking
app.use(cors());            // CORS
app.use(express.json());    // Body parsing
app.use(requireAuth);       // Authentication
app.use("/v1", router);     // Route handler
app.use(errorHandler);      // Error handling
```

### 4. Error Handling Pattern

**Purpose**: Consistent error responses

```typescript
// Custom errors extend base class
class UnauthorizedError extends CustomError {
  statusCode = 401;
  serializeErrors() {
    return [{ message: this.message }];
  }
}

// Centralized error handler
app.use((err, req, res, next) => {
  if (err instanceof CustomError) {
    return res.status(err.statusCode).json({
      errors: err.serializeErrors()
    });
  }
  // ... handle other errors
});
```

### Scalability Considerations

### Horizontal Scaling
- ✅ Stateless services (JWT in headers, not sessions)
- ✅ Docker-ready (each service has Dockerfile)
- ✅ Environment-based configuration
- ⚠️ Database: Single Postgres instance (use read replicas for scale)

### Performance
- ✅ Connection pooling (Prisma)
- ✅ Rate limiting (prevents abuse)
- ✅ Efficient queries (Prisma query optimization)
- ✅ Caching layer (Redis) - **Implemented**

### Monitoring
- ✅ Health checks (`/health`, `/readiness`)
- ✅ Request ID tracking
- ✅ Structured logging (Pino)
- ✅ APM (Prometheus + Grafana + Jaeger) - **Implemented**

## Security Architecture

### Defense in Depth

1. **Gateway Level**
   - Rate limiting
   - CORS policies
   - Security headers (Helmet)

2. **Service Level**
   - JWT verification
   - Input validation (Zod)
   - Config validation

3. **Database Level**
   - Parameterized queries (Prisma)
   - Connection pooling
   - Encrypted connections

### Authentication & Authorization

**Authentication**: Who are you?
- JWT tokens (signed with secret)
- Bearer token in Authorization header
- Token includes: userId, email

**Authorization**: What can you do?
- ✅ Role-based access control (RBAC) - **Implemented**
- Roles: USER, ADMIN, MODERATOR

## Observability Stack
- **Metrics**: Prometheus (scrapes /metrics) + Grafana (Visualizations)
- **Logging**: Pino (JSON logs) -> Promtail -> Loki -> Grafana
- **Tracing**: OpenTelemetry -> Jaeger (Distributed Tracing)

## Performance Optimizations
- **Caching**: Redis layer for expensive read operations (e.g., User Profile)
- **Database**: Connection pooling tuned for high concurrency
- **Rate Limiting**: 100 req/15min protection at Gateway

## Advanced Features
- **RBAC**: Role-based access control (USER, ADMIN, MODERATOR)
- **Auth**: Refresh token flow for secure session management
- **Real-time**: Socket.io server at Gateway for event streaming

## Deployment Architecture

### Development
```
Local Machine
├── Docker Compose
│   ├── Postgres (DB)
│   ├── Redis (Cache)
│   ├── Prometheus (Metrics)
│   ├── Grafana (Dashboards)
│   ├── Loki (Logs)
│   ├── Promtail (Log shipper)
│   └── Jaeger (Tracing)
├── pnpm dev (Services)
└── Hot reload (tsx watch)
```

### Production (Recommended)
```
Kubernetes Cluster
├── API Gateway (LoadBalancer)
├── Auth Service (Deployment: 2+ replicas)
├── Users Service (Deployment: 2+ replicas)
├── PostgreSQL (StatefulSet or managed service)
└── Redis (StatefulSet or managed service)
```

## Next Steps

1. **Message Queue**: Add RabbitMQ/Kafka for async communication
2. **Service Mesh**: Consider Istio for advanced routing
3. **CI/CD**: Implement GitHub Actions pipelines
4. **Testing**: Add comprehensive test suite (Vitest/Supertest)

